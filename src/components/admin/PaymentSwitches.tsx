'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { STRIPE_METHODS, YOOKASSA_METHODS, type ProviderAvailability } from '@/lib/getPaymentProvidersForRegion'
import type { PaymentMethod } from '@/types'

// A card through Stripe is the one method that works in every country: without it some buyers would have nothing to choose
const STRIPE_SWITCHES = STRIPE_METHODS.filter((method) => method.id !== 'card')
const SWITCHES = [...STRIPE_SWITCHES, ...YOOKASSA_METHODS]

export function PaymentSwitches({ availability }: { availability: ProviderAvailability }) {
  const router = useRouter()
  const [saving, setSaving] = useState(false)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const on = form.getAll('method')
    setSaving(true)
    try {
      // Read by getProviderAvailability
      const res = await fetch('/api/admin/content/legal_offer', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          metadata: { paused: form.has('paused'), disabled: SWITCHES.map((method) => method.id).filter((id) => !on.includes(id)) },
        }),
      })
      if (!res.ok) throw new Error(`Failed to save (${res.status})`)
      toast.success('Saved')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Network error')
    } finally {
      setSaving(false)
    }
  }

  const checkboxes = (methods: PaymentMethod[]) =>
    methods.map((method) => (
      <label key={method.id} className="flex w-fit cursor-pointer items-center gap-3 py-1.5 text-sm">
        <input
          type="checkbox"
          name="method"
          value={method.id}
          defaultChecked={!availability.disabled?.includes(method.id)}
          className="h-4 w-4 accent-[#765A37]"
        />
        {method.label.en}
      </label>
    ))

  return (
    <form onSubmit={save} className="admin-card max-w-2xl space-y-8 p-6 text-[var(--fg)]">
      <section>
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" name="paused" defaultChecked={availability.paused} className="mt-0.5 h-4 w-4 shrink-0 accent-[#765A37]" />
          <span>
            <span className="block font-medium">Pause purchases</span>
            <span className="mt-1 block text-[var(--fg-muted)]">
              Buyers still see every piece and can fill their cart, but the checkout button is off and no new order is accepted.
              Payments already under way go through.
            </span>
          </span>
        </label>
      </section>

      <section>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Stripe</legend>
          {checkboxes(STRIPE_SWITCHES)}
          <p className="mt-2 text-sm text-[var(--fg-muted)]">
            Card is always on: it is the only method that works in every country. To stop all sales, pause purchases.
            Stripe’s own card page can still offer Apple Pay and Google Pay: turn them off in the Stripe dashboard too.
          </p>
        </fieldset>
      </section>

      <section>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">YooKassa (Russia and the CIS)</legend>
          {checkboxes(YOOKASSA_METHODS)}
          <p className="mt-2 text-sm text-[var(--fg-muted)]">
            {!availability.yookassa && 'Not connected yet: without YooKassa keys these buyers pay through Stripe and don’t see these methods. '}
            MIR cards are also accepted under Bank card: to stop them, switch off both. With all four off, these buyers pay through Stripe.
          </p>
        </fieldset>
      </section>

      <button type="submit" disabled={saving} className="admin-primary disabled:opacity-50">
        {saving ? 'Saving…' : 'Save'}
      </button>
    </form>
  )
}
