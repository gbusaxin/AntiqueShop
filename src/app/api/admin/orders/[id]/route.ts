import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabaseServer'
import { isValidUUID } from '@/lib/validation'
import { markOrderPaid, relistOrderPieces } from '@/lib/orders'
import { errorSummary } from '@/lib/checkoutMoney'
import type { OrderStatus } from '@/types'

const VALID_STATUSES: OrderStatus[] = ['new', 'awaiting_payment', 'paid', 'shipped', 'completed', 'cancelled', 'refunded']

async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  return profile?.role === 'admin' ? user : null
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireAdmin()
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await params
  if (!isValidUUID(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 })

  const status = (await request.json().catch(() => null))?.status

  if (!VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
  }

  const supabase = createAdminClient()

  // "Paid" by hand (e.g. a bank transfer) goes through the same claim as a webhook: the piece comes off sale,
  // and an order whose piece went to someone else (flagged NEEDS REFUND, status cancelled) can't be revived.
  if (status === 'paid') {
    const { data: order, error: readError } = await supabase.from('orders').select('status, payment_intent_id').eq('id', id).maybeSingle()
    if (readError) return NextResponse.json({ error: 'Failed to update order' }, { status: 500 })
    if (!order) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (order.status === 'paid') return NextResponse.json({ ok: true })
    if (!['new', 'awaiting_payment'].includes(order.status)) {
      return NextResponse.json({ error: 'Only an open order can be marked paid' }, { status: 409 })
    }
    try {
      const { soldElsewhere } = await markOrderPaid(supabase, id, order.payment_intent_id ?? null, 'en')
      if (soldElsewhere.length) return NextResponse.json({ error: 'A piece in this order is already sold or off sale' }, { status: 409 })
    } catch (err) {
      console.error('[admin orders PATCH] mark paid failed', errorSummary(err))
      return NextResponse.json({ error: 'Failed to update order' }, { status: 500 })
    }
    return NextResponse.json({ ok: true })
  }

  // Closing an order by hand frees what it holds, like the webhooks do: an open order's holds, and the pieces
  // of a paid one that hasn't shipped (a shipped piece is with the buyer until it comes back: relist it by hand)
  if (status === 'cancelled' || status === 'refunded') {
    const { data: order, error: readError } = await supabase.from('orders').select('status').eq('id', id).maybeSingle()
    if (readError) return NextResponse.json({ error: 'Failed to update order' }, { status: 500 })
    if (!order) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try {
      if (order.status === 'paid') await relistOrderPieces(supabase, id)
      if (['new', 'awaiting_payment'].includes(order.status)) {
        const { error: holdError } = await supabase.from('product_reservations').delete().eq('order_id', id)
        if (holdError) throw holdError
      }
    } catch (err) {
      console.error('[admin orders PATCH] freeing pieces failed', errorSummary(err))
      return NextResponse.json({ error: 'Failed to update order' }, { status: 500 })
    }
  }

  const { error } = await supabase
    .from('orders')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) {
    console.error('[admin orders PATCH]', errorSummary(error))
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
