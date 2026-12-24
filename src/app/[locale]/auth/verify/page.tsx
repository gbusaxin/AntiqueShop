import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { CabinetPage } from '@/components/ui/CabinetPage'
import { createClient } from '@/lib/supabaseServer'

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  const t = await getTranslations('auth.verify')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const confirmed = !error && !!user?.email_confirmed_at

  return (
    <CabinetPage title={confirmed ? t('successTitle') : t('title')}>
      <p role={error ? 'alert' : 'status'} className="text-lg leading-snug">{error ? t('invalidLink') : confirmed ? t('success') : t('checkEmail')}</p>
      <Link href={confirmed ? '/' : '/auth/login'} className="btn-lux mt-8">{confirmed ? t('goHome') : t('backToLogin')}</Link>
    </CabinetPage>
  )
}
