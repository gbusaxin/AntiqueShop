'use client'

import { useEffect } from 'react'
import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import { CabinetPage } from '@/components/ui/CabinetPage'

export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const t = useTranslations('errors')
  const tCommon = useTranslations('common')

  useEffect(() => {
    console.error('[LocaleError]', error)
  }, [error])

  return (
    <CabinetPage title={t('general')}>
      <p role="alert" className="text-lg leading-snug">{t('unexpectedDescription')}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button onClick={reset} type="button" className="btn-lux">{tCommon('tryAgain')}</button>
        <Link href="/" className="btn-ghost">{tCommon('backToHome')}</Link>
      </div>
    </CabinetPage>
  )
}
