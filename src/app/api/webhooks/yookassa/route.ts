import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabaseServer'
import { cancelOrder, refundOrder } from '@/lib/orders'
import { errorSummary, settlePaidOrder } from '@/lib/checkoutSettlement'
import { fetchYooKassaPayment, fetchYooKassaRefund } from '@/lib/paymentProviders'
import { toMinor } from '@/lib/checkoutMoney'

interface YooKassaNotification {
  type?: string
  event?: string
  object?: { id?: string }
}

/**
 * YooKassa notifications are not signed. Instead of trusting the body, the payment is read back
 * from the YooKassa API with our own credentials (the approach YooKassa recommends), so a forged
 * notification can at most make us look up a payment that doesn't belong to the shop.
 */
export async function POST(request: Request) {
  let notification: YooKassaNotification
  try {
    notification = (await request.json()) as YooKassaNotification
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const objectId = notification.object?.id
  const isRefund = notification.event === 'refund.succeeded'
  if (notification.type !== 'notification' || !objectId || !(isRefund || notification.event?.startsWith('payment.'))) {
    return NextResponse.json({ received: true, ignored: true })
  }

  // A refund notification names the refund; the payment it belongs to is read back from the API too
  const refund = isRefund ? await fetchYooKassaRefund(objectId) : null
  const payment = await fetchYooKassaPayment(isRefund ? (refund?.payment_id ?? '') : objectId)
  if (!payment || (isRefund && !refund)) {
    // Not configured, unknown payment or YooKassa unreachable: a non-2xx makes YooKassa retry later
    return NextResponse.json({ error: 'Payment lookup failed' }, { status: 502 })
  }

  const orderId = payment.metadata?.orderId
  if (!orderId) return NextResponse.json({ received: true, ignored: true })

  const supabase = createAdminClient()
  const eventId = refund ? `yookassa:refund:${refund.id}:${refund.status}` : `yookassa:${payment.id}:${payment.status}`

  // Recorded only after the handler succeeds: a crash mid-handler must leave the provider's retry unblocked.
  // The handlers are idempotent, so two concurrent deliveries of the same event are harmless.
  const { data: seen, error: seenError } = await supabase.from('webhook_events').select('id').eq('id', eventId).maybeSingle()
  if (seenError) {
    console.error('[yookassa webhook] failed to read event log', errorSummary(seenError))
    return NextResponse.json({ error: 'DB error' }, { status: 500 })
  }
  if (seen) return NextResponse.json({ received: true, duplicate: true })

  try {
    if (refund) {
      // Partial refunds keep the order; only the whole amount back closes it
      const full = refund.status === 'succeeded' && payment.amount && toMinor(payment.refunded_amount?.value ?? 0) >= toMinor(payment.amount.value)
      if (full) await refundOrder(supabase, payment.id, 'yookassa', 'refunded in full')
    } else if (payment.status === 'succeeded') {
      // Amount, currency and order come from the API response, never from the notification body
      await settlePaidOrder(
        supabase,
        orderId,
        { provider: 'yookassa', id: payment.id, amount: payment.amount?.value ?? 0, currency: payment.amount?.currency ?? '' },
        'ru'
      )
    } else if (payment.status === 'canceled') {
      if (!(await cancelOrder(supabase, orderId))) throw new Error('cancel failed')
    }
  } catch (err) {
    console.error('[yookassa webhook] failed to update order', orderId, errorSummary(err))
    return NextResponse.json({ error: 'DB update failed' }, { status: 500 })
  }

  await supabase.from('webhook_events').upsert({ id: eventId, provider: 'yookassa' }, { ignoreDuplicates: true })
  return NextResponse.json({ received: true })
}
