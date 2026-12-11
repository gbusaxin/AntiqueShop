'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { OrderStatus } from '@/types'

const STATUSES: OrderStatus[] = ['new', 'awaiting_payment', 'paid', 'shipped', 'completed', 'cancelled', 'refunded']
// Statuses that normally come from the payment webhook or end the order: ask before setting by hand.
const CONFIRM = new Map<OrderStatus, string>([
  ['paid', 'Mark this order as PAID by hand? Only do this if you have confirmed the payment yourself (e.g. bank transfer received).'],
  ['refunded', 'Mark this order as REFUNDED? This only changes the status: the money is not returned automatically, refund it in the payment provider first.'],
  ['cancelled', 'Cancel this order?'],
])
const label = (status: OrderStatus) => (status.charAt(0).toUpperCase() + status.slice(1)).replace(/_/g, ' ')

export function OrderStatusForm({
  orderId,
  currentStatus,
}: {
  orderId: string
  currentStatus: OrderStatus
}) {
  const router = useRouter()
  const [status, setStatus] = useState<OrderStatus>(currentStatus)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    if (status === currentStatus) return
    const question = CONFIRM.get(status)
    if (question && !confirm(`${question}\n\n${label(currentStatus)} → ${label(status)}`)) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        setError(typeof d.error === 'string' ? d.error : `Failed to update (${res.status})`)
        return
      }
      router.refresh()
    } catch {
      setError('Network error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-3">
      {error && <p role="alert" className="text-[11px] admin-status-red">{error}</p>}
      <select
        value={status}
        onChange={(e) => setStatus(e.target.value as OrderStatus)}
        disabled={saving}
        aria-label="Order status"
        className="admin-input"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s} className="bg-[var(--admin-card)] text-[var(--fg)]">
            {label(s)}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={save}
        disabled={saving || status === currentStatus}
        className="admin-primary w-full disabled:opacity-40"
      >
        {saving ? 'Saving…' : 'Update Status'}
      </button>
    </div>
  )
}
