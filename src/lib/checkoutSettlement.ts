// Server-only: the last checks before a provider-confirmed payment marks an order paid.
import { createAdminClient } from '@/lib/supabaseServer'
import { cancelOrder, markOrderPaid } from '@/lib/orders'
import { notifyAdminPaymentProblem } from '@/lib/email'
import { amountMatches } from '@/lib/checkoutMoney'
export { errorSummary } from '@/lib/checkoutMoney'

type AdminClient = ReturnType<typeof createAdminClient>

const PAYABLE_STATUSES = ['new', 'awaiting_payment', 'cancelled']
const SOLD_STATUSES = ['paid', 'shipped', 'completed']

export interface ConfirmedPayment {
  provider: 'stripe' | 'yookassa'
  id: string | null
  /** Decimal amount as the order stores it (12.35), not minor units */
  amount: number | string
  currency: string
}

/**
 * Marks the order paid only when the money matches the order and none of its pieces has been sold
 * to somebody else meanwhile (a late payment for an order whose hold expired). Otherwise the order is
 * cancelled, flagged in `notes` for a refund and the shop is alerted. Safe to call repeatedly.
 * Throws on database errors so the webhook answers non-2xx and the provider retries.
 */
export async function settlePaidOrder(
  supabase: AdminClient,
  orderId: string,
  payment: ConfirmedPayment,
  fallbackLocale: string
): Promise<void> {
  const { data: order, error } = await supabase
    .from('orders')
    .select('id, status, currency, total_eur, total_local, notes, order_items(product_id)')
    .eq('id', orderId)
    .maybeSingle()
  if (error) throw error
  if (!order) {
    console.error('[payments] money arrived for an unknown order', orderId, payment.provider, payment.id)
    await notifyAdminPaymentProblem({ orderNumber: orderId, provider: payment.provider, paymentId: payment.id, problem: 'order not found' })
    return
  }
  if (!PAYABLE_STATUSES.includes(order.status)) return

  let problem: string | null = null
  const expected = order.currency === 'RUB' ? order.total_local : order.total_eur
  if (expected == null || !amountMatches(payment, { amount: expected, currency: order.currency })) {
    problem = `paid ${payment.amount} ${payment.currency}, order expects ${expected} ${order.currency}`
  } else {
    const productIds = ((order.order_items ?? []) as { product_id: string | null }[])
      .map((i) => i.product_id)
      .filter((id): id is string => Boolean(id))
    if (productIds.length) {
      const { data: sold, error: soldError } = await supabase
        .from('order_items')
        .select('order_id, orders!inner(status)')
        .in('product_id', productIds)
        .neq('order_id', orderId)
        .in('orders.status', SOLD_STATUSES)
        .limit(1)
      if (soldError) throw soldError
      if (sold?.length) problem = `a piece of this order was already sold in order ${sold[0].order_id}`
    }
  }

  if (!problem) {
    const { soldElsewhere } = await markOrderPaid(supabase, orderId, payment.id, fallbackLocale)
    if (!soldElsewhere.length) return
    problem = `pieces ${soldElsewhere.join(', ')} were already sold to another order`
  }

  const flag = `NEEDS REFUND (${payment.provider} ${payment.id ?? '?'}): ${problem}`
  // Before the "already flagged" exit, so a retry still frees the holds if the first cancel failed
  if (!(await cancelOrder(supabase, orderId))) throw new Error('cancelling the conflicting order failed')
  if ((order.notes as string | null)?.includes(flag)) return
  console.error('[payments]', orderId, flag)
  const { error: flagError } = await supabase
    .from('orders')
    .update({
      payment_intent_id: payment.id,
      notes: order.notes ? `${flag}\n${order.notes}` : flag,
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId)
  if (flagError) throw flagError
  await notifyAdminPaymentProblem({ orderNumber: orderId, provider: payment.provider, paymentId: payment.id, problem })
}
