'use client'

import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'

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
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-24">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-md text-center"
      >
        <p className="heading-display num-oldstyle mb-8 border-b border-gold/25 pb-8 text-[7rem] italic leading-none text-gold md:text-[9rem]">500</p>
        <h1 className="heading-display mb-4 text-4xl text-[var(--fg)]">{t('general')}</h1>
        <p className="mb-8 text-sm leading-relaxed text-[var(--fg-muted)]">
          {t('unexpectedDescription')}
        </p>
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <button
            onClick={reset}
            type="button"
            className="btn-lux"
          >
            {tCommon('tryAgain')}
          </button>
          <Link
            href="/"
            className="btn-ghost"
          >
            {tCommon('backToHome')}
          </Link>
        </div>
      </motion.div>
    </div>
  )
}
