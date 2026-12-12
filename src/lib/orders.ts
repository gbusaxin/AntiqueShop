// Server-only order lifecycle shared by the checkout routes and the payment webhooks.
import { createAdminClient } from '@/lib/supabaseServer'
import { sendOrderConfirmation, notifyAdminNewOrder, notifyAdminPaymentProblem } from '@/lib/email'
import { isValidUUID } from '@/lib/validation'
import { errorSummary } from '@/lib/checkoutMoney'

type AdminClient = ReturnType<typeof createAdminClient>

/** How long a piece stays held while the buyer is on the payment page (Stripe sessions live 30 min) */
export const CHECKOUT_HOLD_MINUTES = 35
/** SEPA Direct Debit settles in up to 14 business days; the piece stays held until then */
export const ASYNC_PAYMENT_HOLD_DAYS = 21

const OPEN_STATUSES = ['new', 'awaiting_payment']
// Money that actually arrived wins over our own cancellation (e.g. a late SBP payment)
const PAYABLE_STATUSES = [...OPEN_STATUSES, 'cancelled']
const SOLD_STATUSES = ['paid', 'shipped', 'completed']

/** Holds every product for the order, or none. False when somebody else is paying for one of them. */
export async function reserveProducts(supabase: AdminClient, orderId: string, productIds: string[]): Promise<boolean> {
  const expiresAt = new Date(Date.now() + CHECKOUT_HOLD_MINUTES * 60_000).toISOString()
  const { data, error } = await supabase.rpc('reserve_products', {
    p_order_id: orderId,
    p_product_ids: productIds,
    p_expires_at: expiresAt,
  })
  if (error) {
    console.error('[orders] reserve_products failed', errorSummary(error))
    return false
  }
  return data === true
}

/**
 * Cancels an unpaid order and frees its pieces. No-op for orders that are already paid.
 * Returns false on a database error; webhooks must then answer non-2xx so the provider retries.
 */
export async function cancelOrder(supabase: AdminClient, orderId: string): Promise<boolean> {
  const { error } = await supabase
    .from('orders')
    .update({ status: 'cancelled', updated_at: new Date().toISOString() })
    .eq('id', orderId)
    .in('status', OPEN_STATUSES)
  if (error) console.error('[orders] cancel failed', orderId, errorSummary(error))
  const { error: holdError } = await supabase.from('product_reservations').delete().eq('order_id', orderId)
  if (holdError) console.error('[orders] releasing holds failed', orderId, errorSummary(holdError))
  return !error && !holdError
}

/** The buyer confirmed an asynchronous payment (SEPA): keep the pieces held until the money arrives. */
export async function markAwaitingPayment(supabase: AdminClient, orderId: string, paymentId: string | null) {
  const { error } = await supabase
    .from('orders')
    .update({ status: 'awaiting_payment', payment_intent_id: paymentId, updated_at: new Date().toISOString() })
    .eq('id', orderId)
    .eq('status', 'new')
  if (error) throw error

  const holdUntil = new Date(Date.now() + ASYNC_PAYMENT_HOLD_DAYS * 86_400_000).toISOString()
  const { error: holdError } = await supabase.from('product_reservations').update({ expires_at: holdUntil }).eq('order_id', orderId)
  // Without the longer hold the piece is resold in 35 minutes while the SEPA money is on its way
  if (holdError) throw holdError
}

/**
 * Takes the order's pieces off sale for this order, then marks it paid and e-mails the buyer and the shop.
 * Returns the pieces already sold to another order: then nothing is marked and the payment must be refunded.
 * Idempotent: a piece already taken by this order stays taken, and only an open order is marked paid,
 * so a repeated webhook sends nothing twice. Throws on database errors so the provider retries.
 * Call it through settlePaidOrder, which checks the amount and flags conflicts.
 */
export async function markOrderPaid(
  supabase: AdminClient,
  orderId: string,
  paymentId: string | null,
  fallbackLocale: string
): Promise<{ soldElsewhere: string[] }> {
  // orderId goes into a PostgREST filter string below
  if (!isValidUUID(orderId)) throw new Error(`markOrderPaid: invalid order id`)

  const { data: lines, error: linesError } = await supabase.from('order_items').select('product_id').eq('order_id', orderId)
  if (linesError) throw linesError
  const productIds = [...new Set((lines ?? []).map((l) => l.product_id as string | null).filter((id): id is string => Boolean(id)))]

  if (productIds.length) {
    // Atomic claim: a piece still on sale, or already ours. A piece the shop took off sale (sold in store,
    // hidden) is never claimed, even with sold_order_id null. Two payments for one piece can't both win.
    const { data: claimed, error: claimError } = await supabase
      .from('products')
      .update({ is_available: false, sold_order_id: orderId, updated_at: new Date().toISOString() })
      .in('id', productIds)
      .or(`is_available.is.true,sold_order_id.eq.${orderId}`)
      .select('id')
    if (claimError) throw claimError

    const claimedIds = new Set((claimed ?? []).map((p) => p.id as string))
    const soldElsewhere = productIds.filter((id) => !claimedIds.has(id))
    if (soldElsewhere.length) {
      // Give back what this payment just took: it will be refunded, the pieces stay with the shop.
      const { error: releaseError } = await supabase
        .from('products')
        .update({ is_available: true, sold_order_id: null, updated_at: new Date().toISOString() })
        .eq('sold_order_id', orderId)
      if (releaseError) console.error('[orders] failed to release pieces after a conflict', orderId, errorSummary(releaseError))
      return { soldElsewhere }
    }
  }

  const { data: order, error } = await supabase
    .from('orders')
    .update({ status: 'paid', payment_intent_id: paymentId, updated_at: new Date().toISOString() })
    .eq('id', orderId)
    .in('status', PAYABLE_STATUSES)
    .select('id, email, total_eur, region, payment_provider, locale, order_items(product_id, quantity, price_eur, products(name_en, name_ru, name_de))')
    .maybeSingle()

  if (error) throw error
  if (!order) return { soldElsewhere: [] }

  const orderItems = (order.order_items ?? []) as {
    product_id: string | null
    quantity: number
    price_eur: number
    products: { name_en?: string; name_ru?: string; name_de?: string } | null
  }[]

  await supabase.from('product_reservations').delete().eq('order_id', orderId)

  const locale = (order.locale as string | null) ?? fallbackLocale
  const localName = (p: { name_en?: string; name_ru?: string; name_de?: string } | null) =>
    (locale === 'ru' ? p?.name_ru : locale === 'de' ? p?.name_de : p?.name_en) ?? p?.name_en ?? p?.name_ru
  const items = orderItems.map((i) => ({
    name: localName(i.products) ?? 'Item',
    quantity: i.quantity,
    priceEur: i.price_eur,
  }))

  await Promise.all([
    order.email
      ? sendOrderConfirmation({
          to: order.email as string,
          orderNumber: order.id as string,
          items,
          totalEur: order.total_eur as number,
          locale,
        })
      : Promise.resolve(),
    notifyAdminNewOrder({
      orderNumber: order.id as string,
      totalEur: order.total_eur as number,
      region: order.region as string,
      provider: order.payment_provider as string,
      customerEmail: (order.email as string | null) ?? '',
    }),
  ])
  return { soldElsewhere: [] }
}

/**
 * Writes what the provider reported (refund, dispute) into the order's notes and e-mails the shop, once.
 * Returns the order, or null when the payment belongs to no order. Throws on database errors.
 */
export async function flagOrderPayment(
  supabase: AdminClient,
  paymentId: string,
  provider: string,
  problem: string,
  action: string
): Promise<{ id: string; status: string } | null> {
  const { data: order, error } = await supabase
    .from('orders')
    .select('id, status, notes')
    .eq('payment_intent_id', paymentId)
    .maybeSingle()
  if (error) throw error
  if (!order) return null

  const flag = `${provider.toUpperCase()} ${paymentId}: ${problem}`
  if (!(order.notes as string | null)?.includes(flag)) {
    const { error: noteError } = await supabase
      .from('orders')
      .update({ notes: order.notes ? `${flag}\n${order.notes}` : flag, updated_at: new Date().toISOString() })
      .eq('id', order.id)
    if (noteError) throw noteError
    await notifyAdminPaymentProblem({
      orderNumber: order.id as string,
      provider,
      paymentId,
      problem,
      subject: `Order #${order.id}: ${problem}`,
      action,
    })
  }
  return { id: order.id as string, status: order.status as string }
}

/**
 * The money went back to the buyer (a full refund or a lost dispute). An order that hadn't shipped puts its
 * pieces back on sale; a shipped one keeps them off sale, since the piece is with the buyer until it comes back.
 * Idempotent; throws on database errors so the provider retries.
 */
export async function refundOrder(supabase: AdminClient, paymentId: string, provider: string, reason: string): Promise<void> {
  const { data: order, error } = await supabase
    .from('orders')
    .select('id, status')
    .eq('payment_intent_id', paymentId)
    .in('status', SOLD_STATUSES)
    .maybeSingle()
  if (error) throw error
  if (!order) return

  const unshipped = order.status === 'paid'
  // Pieces and the shop's note first: if either fails the order is still "paid", so the provider's retry
  // finds it and tries again (both are safe to repeat)
  if (unshipped) await relistOrderPieces(supabase, order.id)
  await flagOrderPayment(
    supabase,
    paymentId,
    provider,
    reason,
    unshipped
      ? 'The order is marked refunded and its pieces are back on sale.'
      : 'The order had shipped: it is marked refunded, but its pieces stay off sale. Relist them in the admin once they are back.'
  )
  const { error: statusError } = await supabase
    .from('orders')
    .update({ status: 'refunded', updated_at: new Date().toISOString() })
    .eq('id', order.id)
    .eq('status', order.status)
  if (statusError) throw statusError
}

/** Puts the pieces a paid order took off sale back on sale. Throws on database errors. */
export async function relistOrderPieces(supabase: AdminClient, orderId: string): Promise<void> {
  const { error } = await supabase
    .from('products')
    .update({ is_available: true, sold_order_id: null, updated_at: new Date().toISOString() })
    .eq('sold_order_id', orderId)
  if (error) throw error
}
