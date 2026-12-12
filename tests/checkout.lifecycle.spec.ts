import { test, expect, type APIRequestContext } from '@playwright/test'
import { loadEnvConfig } from '@next/env'
import Stripe from 'stripe'

/**
 * The whole life of a Stripe order on the server: checkout holds a real piece, a signed
 * `checkout.session.completed` marks it paid and sells the piece, a signed `charge.refunded`
 * marks it refunded and puts the piece back on sale. Stripe's hosted page is skipped: the events
 * are built from the real test-mode session and signed with the server's webhook secret.
 *
 * Writes orders and flips a product's availability, so it runs only when E2E_CHECKOUT=1 and the
 * server uses an isolated database (a test Supabase project), never the shop's live one:
 *   E2E_CHECKOUT=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:3200 npx playwright test checkout.lifecycle --project=chromium
 * The server and this test must share STRIPE_SECRET_KEY (sk_test_…) and STRIPE_WEBHOOK_SECRET.
 */

loadEnvConfig(process.cwd(), false, { info: () => {}, error: () => {} })
const env = process.env
const run = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

test.skip(env.E2E_CHECKOUT !== '1', 'Set E2E_CHECKOUT=1 against an isolated database to run')

async function firstAvailableProduct() {
  const res = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/products?select=id,price_eur&is_available=eq.true&limit=1`, {
    headers: { apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: `Bearer ${env.NEXT_PUBLIC_SUPABASE_ANON_KEY}` },
  })
  const [product] = (await res.json()) as { id: string; price_eur: number }[]
  return product
}

async function isAvailable(id: string) {
  const res = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/products?select=is_available&id=eq.${id}`, {
    headers: { apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: `Bearer ${env.NEXT_PUBLIC_SUPABASE_ANON_KEY}` },
  })
  const rows = (await res.json()) as { is_available: boolean }[]
  return rows[0]?.is_available ?? false // a sold piece is hidden from anon by RLS (products_read), so no row means sold
}

async function sendEvent(request: APIRequestContext, stripe: Stripe, type: string, object: object) {
  const payload = JSON.stringify({ id: `evt_e2e_${run}_${type}`, object: 'event', type, data: { object } })
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: env.STRIPE_WEBHOOK_SECRET! })
  const res = await request.post('/api/webhooks/stripe', {
    data: payload,
    headers: { 'content-type': 'application/json', 'stripe-signature': signature },
  })
  expect(res.status(), `${type} webhook`).toBe(200)
}

async function orderStatus(request: APIRequestContext, orderId: string) {
  const res = await request.get(`/api/checkout/status?orderId=${orderId}`, { headers: { 'x-real-ip': `198.51.100.${run.length}` } })
  return ((await res.json()) as { status: string }).status
}

test('stripe order: held, paid, sold, refunded, back on sale', async ({ request }) => {
  expect(env.STRIPE_SECRET_KEY, 'needs a Stripe test key').toMatch(/^sk_test_/)
  expect(env.STRIPE_WEBHOOK_SECRET).toMatch(/^whsec_/)
  const stripe = new Stripe(env.STRIPE_SECRET_KEY!, { apiVersion: '2025-02-24.acacia' })

  const product = await firstAvailableProduct()
  expect(product, 'needs one piece on sale').toBeTruthy()

  const checkout = await request.post('/api/checkout/stripe', {
    headers: { 'x-real-ip': `203.0.113.${Math.floor(Math.random() * 250) + 1}` },
    data: {
      items: [{ productId: product.id, quantity: 1, priceEur: product.price_eur }],
      email: `e2e+${run}@example.com`,
      paymentMethodId: 'card',
      deliveryMethod: 'standard',
      locale: 'en',
      shippingAddress: { country: 'DE', city: 'Berlin', address_line_1: 'Teststraße 1', recipient_name: 'E2E Test' },
    },
  })
  expect(checkout.status(), await checkout.text()).toBe(200)
  const sessionId = /cs_test_[A-Za-z0-9]+/.exec(((await checkout.json()) as { url: string }).url)?.[0]
  expect(sessionId).toBeTruthy()

  const session = await stripe.checkout.sessions.retrieve(sessionId!)
  const orderId = session.metadata!.orderId
  const paymentIntent = `pi_e2e_${run}`

  await sendEvent(request, stripe, 'checkout.session.completed', { ...session, payment_status: 'paid', payment_intent: paymentIntent })
  expect(await orderStatus(request, orderId)).toBe('paid')
  expect(await isAvailable(product.id)).toBe(false)

  await sendEvent(request, stripe, 'charge.refunded', { id: `ch_e2e_${run}`, object: 'charge', payment_intent: paymentIntent, refunded: true })
  expect(await orderStatus(request, orderId)).toBe('refunded')
  expect(await isAvailable(product.id)).toBe(true)
})
