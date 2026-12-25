import { test, expect, type APIResponse } from '@playwright/test'
import { loadEnvConfig } from '@next/env'
import { cutout } from '../src/lib/cutout'
import { getPaymentMethodsForRegion, getPaymentProvider, isMethodAllowed } from '../src/lib/getPaymentProvidersForRegion'

/**
 * Deploy smoke: the customer pages respond and the security fences hold.
 * HTTP-only (no browser) so the whole file runs in seconds against a production build.
 * Nothing here depends on specific products; pages that need the database skip when Supabase is down.
 */

const isProdBuild = !!process.env.CI || (process.env.PLAYWRIGHT_BASE_URL ?? '').startsWith('https://')
const LOCALES = ['ru', 'en', 'de'] as const
const FAKE_ID = '00000000-0000-4000-8000-000000000000'

// The app's /api/health does not touch the database, so ask Supabase directly (same env the app uses).
let supabaseUp: Promise<boolean> | undefined
function backendUp(): Promise<boolean> {
  return (supabaseUp ??= (async () => {
    loadEnvConfig(process.cwd(), false, { info: () => {}, error: () => {} })
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (!url || !key) return false
    try {
      const res = await fetch(`${url}/rest/v1/products?select=id&limit=1`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(5_000),
      })
      return res.ok
    } catch {
      return false
    }
  })())
}

async function skipIfBackendDown() {
  test.skip(!(await backendUp()), 'Supabase is unreachable (paused?) — data pages cannot render')
}

async function expectHtml(res: APIResponse, lang?: string) {
  expect(res.status(), `${res.url()} status`).toBe(200)
  expect(res.headers()['content-type']).toContain('text/html')
  const html = await res.text()
  const htmlLang = html.match(/<html[^>]*\slang="([^"]+)"/)?.[1]
  if (lang) expect(htmlLang, `${res.url()} <html lang>`).toBe(lang)
  else expect(LOCALES).toContain(htmlLang)
}

test.describe('pages respond', () => {
  test('health endpoint', async ({ request }) => {
    const res = await request.get('/api/health')
    expect(res.status()).toBe(200)
    expect(await res.json()).toMatchObject({ status: 'ok' })
  })

  for (const path of ['/en/auth/login', '/en/auth/register', '/en/auth/forgot-password', '/en/cart']) {
    test(`static page ${path}`, async ({ request }) => {
      await expectHtml(await request.get(path), 'en')
    })
  }

  for (const locale of LOCALES) {
    for (const doc of ['privacy', 'offer']) {
      test(`legal ${locale}/${doc} has <html lang="${locale}">`, async ({ request }) => {
        await expectHtml(await request.get(`/${locale}/legal/${doc}`), locale)
      })
    }
  }

  test('root redirects to a localized home page', async ({ request }) => {
    await skipIfBackendDown()
    await expectHtml(await request.get('/'))
  })

  for (const locale of LOCALES) {
    test(`home /${locale}`, async ({ request }) => {
      await skipIfBackendDown()
      await expectHtml(await request.get(`/${locale}`), locale)
    })
  }

  test('catalog', async ({ request }) => {
    await skipIfBackendDown()
    await expectHtml(await request.get('/en/catalog'), 'en')
  })

  test('product route: unknown slug is a 404, not a crash', async ({ request }) => {
    await skipIfBackendDown()
    const res = await request.get('/en/catalog/smoke-no-such-product-0000')
    // The route has loading.tsx, so Next streams a 200 before notFound() runs; it must still be a noindexed not-found page
    if (res.status() !== 404) {
      expect(res.status()).toBe(200)
      expect(await res.text()).toContain('name="robots" content="noindex')
    }
  })
})

test('payment methods switched off in /admin/payments are neither offered nor accepted', () => {
  const offered = (region: 'EU' | 'CIS', country: string, disabled: string[]) =>
    getPaymentMethodsForRegion(region, { yookassa: true, disabled }, country).map((method) => method.id)

  expect(offered('CIS', 'RU', [])).toEqual(['bank_card', 'sbp', 'yoo_money', 'mir'])
  expect(offered('CIS', 'RU', ['mir'])).toEqual(['bank_card', 'sbp', 'yoo_money'])
  expect(offered('EU', 'DE', ['mir', 'klarna'])).toEqual(['card', 'apple_pay', 'google_pay', 'sepa'])
  expect(isMethodAllowed('mir', 'CIS', { yookassa: true, disabled: ['mir'] }, 'RU')).toBe(false)

  // Without a single YooKassa method these buyers pay through Stripe instead of facing an empty list
  const noYookassa = { yookassa: true, disabled: ['bank_card', 'sbp', 'yoo_money', 'mir'] }
  expect(getPaymentProvider('CIS', noYookassa)).toBe('stripe')
  expect(isMethodAllowed('card', 'CIS', noYookassa, 'RU')).toBe(true)
})

test('withdrawing from a contract (EU law): a button on every page, no account, no half-empty statements', async ({ request }) => {
  const LABELS = [['ru', 'Отказаться от договора', 'Подтвердить отказ'], ['en', 'Withdraw from contract', 'Confirm withdrawal'], ['de', 'Vertrag widerrufen', 'Widerruf bestätigen']]
  for (const [locale, open, confirm] of LABELS) {
    const footer = (await (await request.get(`/${locale}/contacts`)).text()).split('data-testid="site-footer"')[1]
    expect(footer).toContain(`href="/${locale}/withdrawal"`)
    expect(footer).toContain(open)
    const page = await request.get(`/${locale}/withdrawal`, { maxRedirects: 0 })
    expect(page.status()).toBe(200)
    expect(await page.text()).toContain(confirm)
  }
  const statement = { name: 'Anna', order: '1A2B3C4D', email: 'anna@example.com' }
  for (const data of [{ ...statement, name: ' ' }, { ...statement, order: '' }, { ...statement, email: 'anna' }, 'text']) {
    expect((await request.post('/api/withdrawal', { data })).status(), JSON.stringify(data)).toBe(400)
  }
})

test('a withdrawal ends with a receipt to keep', async ({ page }) => {
  await page.route('**/api/withdrawal', (route) => route.fulfill({ json: { received: '25 December 2026 at 14:05:33 CET', emailed: false } }))
  await page.goto('/en/withdrawal')
  await page.getByRole('button', { name: 'Confirm withdrawal' }).click()
  await expect(page.locator('main form [role=alert]')).toHaveCount(3)
  await page.locator('main input[name=name]').fill('Ann')
  await page.locator('main input[name=order]').fill('1A2B3C4D')
  await page.locator('main input[name=email]').fill('ann@example.com')
  await page.getByRole('button', { name: 'Confirm withdrawal' }).click()
  await expect(page.getByRole('heading', { name: 'We have received your withdrawal' })).toBeFocused()
  await expect(page.locator('main dt')).toHaveText(['Your Name', 'Order Number', 'Email', 'Received'])
  await expect(page.locator('main dd')).toHaveText(['Ann', '1A2B3C4D', 'ann@example.com', '25 December 2026 at 14:05:33 CET'])
  await expect(page.getByText('We could not send the confirmation email.')).toBeVisible()
})

test('a photo uploaded without its background stands on the shelf as it is', () => {
  const uploaded = 'https://example.supabase.co/storage/v1/object/public/products-images/products/cutout-600x900-3f0c.webp'
  expect(cutout(uploaded)).toEqual({ src: uploaded, ratio: 600 / 900 })
  expect(cutout(uploaded.replace('cutout-600x900-', ''))).toBeUndefined()
})

test.describe('security regressions', () => {
  const ADMIN_API: [string, string][] = [
    ['GET', '/api/admin/categories'],
    ['POST', '/api/admin/categories'],
    ['POST', '/api/admin/categories/reorder'],
    ['PATCH', `/api/admin/categories/${FAKE_ID}`],
    ['DELETE', `/api/admin/categories/${FAKE_ID}`],
    ['POST', '/api/admin/products'],
    ['POST', '/api/admin/products/bulk'],
    ['PATCH', `/api/admin/products/${FAKE_ID}`],
    ['DELETE', `/api/admin/products/${FAKE_ID}`],
    ['POST', '/api/admin/blog'],
    ['POST', '/api/admin/blog/upload'],
    ['PATCH', `/api/admin/blog/${FAKE_ID}`],
    ['DELETE', `/api/admin/blog/${FAKE_ID}`],
    ['PATCH', `/api/admin/orders/${FAKE_ID}`],
    ['PATCH', `/api/admin/contacts/${FAKE_ID}`],
    ['PATCH', `/api/admin/content/${FAKE_ID}`],
    ['POST', '/api/admin/upload'],
    ['POST', '/api/admin/geocode'],
    ['GET', '/api/admin/import/etsy'],
    ['POST', '/api/admin/import/etsy'],
  ]

  test('admin API rejects anonymous callers', async ({ request }) => {
    const results = await Promise.all(
      ADMIN_API.map(async ([method, url]) => {
        const res = await request.fetch(url, { method, data: {}, maxRedirects: 0 })
        return `${method} ${url} -> ${res.status()}`
      })
    )
    const open = results.filter((r) => !/-> 40[13]$/.test(r))
    expect(open, 'admin endpoints answering without a session').toEqual([])
  })

  test('/admin redirects anonymous visitors to login', async ({ request }) => {
    const res = await request.get('/admin', { maxRedirects: 0 })
    expect([303, 307, 308]).toContain(res.status())
    expect(res.headers()['location']).toMatch(/\/auth\/login/)
  })

  test('auth callback never redirects off-site through a forged locale', async ({ request }) => {
    for (const path of ['/%2F%2Fevil.com/auth/callback', '/%5C%5Cevil.com/auth/callback']) {
      const res = await request.get(path, { maxRedirects: 0 })
      expect(res.headers()['location'] ?? '', path).not.toMatch(/evil\.com/)
    }
  })

  test('RSC request to /admin/orders does not leak admin content', async ({ request }) => {
    const tree = ['', { children: ['admin', { children: ['__PAGE__', {}] }] }, null, null, true]
    const res = await request.get('/admin/orders', {
      maxRedirects: 0,
      headers: { RSC: '1', 'Next-Router-State-Tree': encodeURIComponent(JSON.stringify(tree)) },
    })
    const body = await res.text()
    expect(body).not.toContain('Order ID')
    expect(body).not.toMatch(/total_eur|payment_provider/)
    // Either an HTTP redirect/denial, or a flight payload that redirects to login
    const redirected = [303, 307, 308, 401, 403].includes(res.status())
    expect(redirected || /NEXT_REDIRECT|\/auth\/login/.test(body), `status ${res.status()}`).toBe(true)
  })

  test('Stripe webhook rejects a forged signature', async ({ request }) => {
    const data = JSON.stringify({ id: 'evt_forged', type: 'checkout.session.completed', data: { object: {} } })
    const probe = await request.post('/api/webhooks/stripe', { data, headers: { 'content-type': 'application/json' } })
    test.skip(probe.status() === 500 && (await probe.text()).includes('not configured'), 'STRIPE_WEBHOOK_SECRET is not set in this environment')
    const unsigned = await request.post('/api/webhooks/stripe', { data, headers: { 'content-type': 'application/json' } })
    expect(unsigned.status()).toBe(400)
    const forged = await request.post('/api/webhooks/stripe', {
      data,
      headers: { 'content-type': 'application/json', 'stripe-signature': `t=${Math.floor(Date.now() / 1000)},v1=${'0'.repeat(64)}` },
    })
    expect(forged.status()).toBe(400)
  })

  test('YooKassa webhook rejects malformed and forged notifications', async ({ request }) => {
    const malformed = await request.post('/api/webhooks/yookassa', {
      // Buffer, so Playwright sends the bytes as-is instead of JSON-encoding the string
      data: Buffer.from('{not json'),
      headers: { 'content-type': 'application/json' },
    })
    expect(malformed.status()).toBe(400)
    // Unsigned by design: the route re-reads the payment from YooKassa, so a fake id must never be accepted
    const forged = await request.post('/api/webhooks/yookassa', {
      data: { type: 'notification', event: 'payment.succeeded', object: { id: 'smoke-forged-payment' } },
    })
    expect([400, 401, 403, 502], `status ${forged.status()}`).toContain(forged.status())
  })

  test('Stripe checkout: malformed JSON is a 400, not a 500', async ({ request }) => {
    const res = await request.post('/api/checkout/stripe', {
      data: '{"items": [',
      headers: { 'content-type': 'application/json' },
    })
    // Rate limit (10/h per IP) runs first; hitting it is not a regression
    test.skip(res.status() === 429, 'checkout rate limit reached for this IP')
    expect(res.status()).toBe(400)
  })
})

// The middleware once sat at the repo root, where Next silently ignores it when the app lives in src/
test('middleware runs: locale redirect and region cookie', async ({ request }) => {
  const root = await request.get('/', { headers: { 'accept-language': 'ru-RU,ru;q=0.9' }, maxRedirects: 0 })
  expect(root.status()).toBe(307)
  expect(root.headers()['location']).toMatch(/\/ru$/)
  // The first response sets it; later requests in this context already carry the cookie
  const cookies = root.headersArray().filter((h) => h.name.toLowerCase() === 'set-cookie').map((h) => h.value)
  expect(cookies.some((c) => c.startsWith('user_region='))).toBe(true)
})

test.describe('security headers', () => {
  test('HTML responses carry CSP, framing and sniffing protection', async ({ request }) => {
    const res = await request.get('/en/auth/login')
    expect(res.status()).toBe(200)
    const h = res.headers()
    const csp = h['content-security-policy'] ?? ''
    expect(csp).toContain("default-src")
    expect(csp).toContain("object-src 'none'")
    const frameBlocked = /frame-ancestors 'none'|frame-ancestors 'self'/.test(csp) || /DENY|SAMEORIGIN/i.test(h['x-frame-options'] ?? '')
    expect(frameBlocked, 'frame-ancestors or X-Frame-Options').toBe(true)
    expect(h['x-content-type-options']).toBe('nosniff')
    expect(h['x-powered-by']).toBeUndefined()
    if (isProdBuild) expect(h['strict-transport-security']).toMatch(/max-age=\d{7,}/)
  })
})
