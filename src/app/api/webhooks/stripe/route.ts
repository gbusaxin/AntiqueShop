import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createAdminClient } from '@/lib/supabaseServer'
import { cancelOrder, markAwaitingPayment } from '@/lib/orders'
import { errorSummary, settlePaidOrder } from '@/lib/checkoutSettlement'
import { getStripe } from '@/lib/paymentProviders'

function paymentIntentId(session: Stripe.Checkout.Session): string | null {
  return typeof session.payment_intent === 'string' ? session.payment_intent : (session.payment_intent?.id ?? null)
}

/** The money Stripe collected, checked against the order before it is marked paid */
function settleSession(supabase: ReturnType<typeof createAdminClient>, orderId: string, session: Stripe.Checkout.Session) {
  return settlePaidOrder(
    supabase,
    orderId,
    { provider: 'stripe', id: paymentIntentId(session), amount: (session.amount_total ?? 0) / 100, currency: session.currency ?? '' },
    'en'
  )
}

export async function POST(request: Request) {
  const stripe = getStripe()
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

  if (!stripe || !webhookSecret || !webhookSecret.startsWith('whsec_') || webhookSecret === 'whsec_...') {
    return NextResponse.json({ error: 'Stripe not configured' }, { status: 500 })
  }

  const body = await request.text()
  const signature = request.headers.get('stripe-signature')
  if (!signature) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
  } catch (err) {
    console.error('[stripe webhook] signature verification failed', errorSummary(err))
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const supabase = createAdminClient()

  // Recorded only after the handler succeeds: a crash mid-handler must leave the provider's retry unblocked.
  // The handlers are idempotent, so two concurrent deliveries of the same event are harmless.
  const { data: seen, error: seenError } = await supabase.from('webhook_events').select('id').eq('id', event.id).maybeSingle()
  if (seenError) {
    console.error('[stripe webhook] failed to read event log', errorSummary(seenError))
    return NextResponse.json({ error: 'DB error' }, { status: 500 })
  }
  if (seen) return NextResponse.json({ received: true, duplicate: true })

  try {
    switch (event.type) {
      // Cards, wallets and Klarna are paid here; SEPA is only confirmed and settles days later
      case 'checkout.session.completed': {
        const session = event.data.object
        const orderId = session.metadata?.orderId
        if (!orderId) break
        if (session.payment_status === 'paid' || session.payment_status === 'no_payment_required') {
          await settleSession(supabase, orderId, session)
        } else {
          await markAwaitingPayment(supabase, orderId, paymentIntentId(session))
        }
        break
      }

      case 'checkout.session.async_payment_succeeded': {
        const session = event.data.object
        const orderId = session.metadata?.orderId
        if (orderId) await settleSession(supabase, orderId, session)
        break
      }

      // SEPA bounced, or the buyer never paid: the pieces go back on sale
      case 'checkout.session.async_payment_failed':
      case 'checkout.session.expired': {
        const orderId = event.data.object.metadata?.orderId
        if (orderId && !(await cancelOrder(supabase, orderId))) throw new Error('cancel failed')
        break
      }

      // Fires for partial refunds too; only a full refund closes the order
      case 'charge.refunded': {
        const pi = event.data.object.payment_intent
        if (pi && event.data.object.refunded) {
          await supabase
            .from('orders')
            .update({ status: 'refunded', updated_at: new Date().toISOString() })
            .eq('payment_intent_id', typeof pi === 'string' ? pi : pi.id)
            .in('status', ['paid', 'shipped', 'completed'])
        }
        break
      }
    }
  } catch (err) {
    console.error(`[stripe webhook] failed to handle ${event.type}`, event.id, errorSummary(err))
    // Forget the event so Stripe's retry is processed instead of skipped as a duplicate
    return NextResponse.json({ error: 'Handler failed' }, { status: 500 })
  }

  await supabase.from('webhook_events').upsert({ id: event.id, provider: 'stripe' }, { ignoreDuplicates: true })
  return NextResponse.json({ received: true })
}
