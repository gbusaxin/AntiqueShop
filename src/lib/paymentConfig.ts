// Server-only: reads secrets. Never import from a client component.
import { z } from 'zod'
import { createClient } from '@/lib/supabaseServer'
import type { ProviderAvailability } from '@/lib/getPaymentProvidersForRegion'

const switches = z.object({ paused: z.boolean().catch(false), disabled: z.array(z.string()).catch([]) })

/** A placeholder copied from .env.example (`your-shop-id`, a key ending in `...`) is not a real credential */
function isRealSecret(value: string | undefined): value is string {
  return Boolean(value) && !/^your[-_]|\.\.\.$/i.test(value as string)
}

/** What buyers can pay with right now: the providers this deployment has keys for, and the switches in /admin/payments. */
export async function getProviderAvailability(): Promise<ProviderAvailability> {
  const { data, error } = await (await createClient())
    .from('site_content')
    .select('metadata')
    // The switches are kept with the public offer: page_key allows only the four pages, a row of their own needs a migration
    .eq('page_key', 'legal_offer')
    .maybeSingle()
  if (error) console.error('[payment switches]', error)
  return {
    yookassa: isRealSecret(process.env.YOOKASSA_SHOP_ID) && isRealSecret(process.env.YOOKASSA_SECRET_KEY),
    // Unreadable switches count as a pause: an order must not slip through one, and without the database there are no orders anyway
    ...(error ? { paused: true, disabled: [] } : switches.parse(data?.metadata ?? {})),
  }
}

export function getStripeSecretKey(): string | null {
  const key = process.env.STRIPE_SECRET_KEY
  return isRealSecret(key) ? key : null
}
