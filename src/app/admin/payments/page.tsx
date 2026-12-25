import { requireAdminPage } from '@/lib/supabaseServer'
import { getProviderAvailability } from '@/lib/paymentConfig'
import { PaymentSwitches } from '@/components/admin/PaymentSwitches'

export default async function AdminPayments() {
  await requireAdminPage()
  return (
    <div>
      <h1 className="mb-6 font-serif text-2xl text-[var(--fg)]">Payments</h1>
      <PaymentSwitches availability={await getProviderAvailability()} />
    </div>
  )
}
