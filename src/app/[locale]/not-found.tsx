import { Link } from '@/i18n/navigation'
import { getTranslations } from 'next-intl/server'
import { CabinetPage } from '@/components/ui/CabinetPage'

export default async function NotFound() {
  const t = await getTranslations('errors')
  const tCommon = await getTranslations('common')
  return (
    <CabinetPage title={t('notFound')} piece="3d7c1ce7-e36d-4cf3-b914-351dd5f89181">
      <p className="text-lg leading-snug">{t('notFoundDescription')}</p>
      <Link href="/" className="btn-lux mt-8">{tCommon('backToHome')}</Link>
    </CabinetPage>
  )
}
