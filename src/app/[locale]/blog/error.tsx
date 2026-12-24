'use client'

import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { CabinetPage } from '@/components/ui/CabinetPage'

export default function BlogError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations('blog')
  const locale = useLocale()
  return (
    <CabinetPage title={t('errorTitle')}>
      <p role="alert" className="text-lg leading-snug">{t('errorDescription')}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="btn-lux">{t('retry')}</button>
        <Link href="/blog" locale={locale} className="btn-ghost">{t('backToBlog')}</Link>
      </div>
    </CabinetPage>
  )
}
