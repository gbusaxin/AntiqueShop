'use client'

import { useState, useEffect } from 'react'
import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'

const COOKIE_KEY = 'cookie_consent'

type ConsentState = 'accepted' | 'declined' | null

/**
 * `initialConsent` comes from the cookie on the server, so the banner is in the first HTML paint
 * (with a CSS entrance) instead of popping in after hydration — on phones it is often the largest
 * element on screen, and a late banner made LCP several seconds slower.
 */
export function CookieBanner({ initialConsent = null }: { initialConsent?: ConsentState }) {
  const t = useTranslations('cookie')
  const tCommon = useTranslations('common')
  const [consent, setConsent] = useState<ConsentState>(initialConsent)
  const [showDetails, setShowDetails] = useState(false)
  const [showChoices, setShowChoices] = useState(false)

  useEffect(() => {
    // localStorage is the source of truth in the browser (the cookie may be missing on old visits)
    const stored = localStorage.getItem(COOKIE_KEY)
    setConsent(stored === 'accepted' || stored === 'declined' ? stored : null)

    function onStorageChange(e: StorageEvent) {
      if (e.key !== COOKIE_KEY) return
      setConsent(e.newValue === 'accepted' || e.newValue === 'declined' ? e.newValue : null)
    }

    window.addEventListener('storage', onStorageChange)
    return () => window.removeEventListener('storage', onStorageChange)
  }, [])

  function choose(consent: 'accepted' | 'declined') {
    localStorage.setItem(COOKIE_KEY, consent)
    document.cookie = `${COOKIE_KEY}=${consent}; max-age=${60 * 60 * 24 * 365}; path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`
    setConsent(consent)
    setShowChoices(false)
    window.dispatchEvent(new CustomEvent('cookie-consent-changed', { detail: { consent } }))
  }

  if (consent !== null && !showChoices) {
    return (
      <button
        type="button"
        onClick={() => setShowChoices(true)}
        className="fixed bottom-4 left-4 z-[100] border border-input bg-background px-3 py-2 text-sm text-foreground hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {t('settings')}
      </button>
    )
  }

  return (
      <div
        className="hero-rise fixed bottom-0 left-0 right-0 z-[100] border-t border-gold/25 bg-card text-foreground shadow-[0_-20px_40px_-30px_rgb(0_0_0/0.4)]"
      >
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex-1 pr-4">
              <p className="text-sm leading-relaxed text-foreground">
                {t.rich('disclosure', {
                  privacy: (chunks) => (
                    <Link href="/legal/privacy" className="underline decoration-primary/50 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                      {chunks}
                    </Link>
                  ),
                })}
              </p>

              <AnimatePresence>
                {showDetails && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {[
                        {
                          name: t('categories.essential.name'),
                          desc: t('categories.essential.description'),
                          always: true,
                        },
                        {
                          name: t('categories.analytics.name'),
                          desc: t('categories.analytics.description'),
                          always: false,
                        },
                        {
                          name: t('categories.preferences.name'),
                          desc: t('categories.preferences.description'),
                          // Language/region cookies are set on the visitor's own choice whatever the consent, so not "optional"
                          always: true,
                        },
                      ].map((cat) => (
                        <div key={cat.name} className="rounded border border-input p-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium uppercase tracking-wider text-primary">
                              {cat.name}
                            </span>
                            <span
                              className="text-xs text-muted-foreground"
                            >
                              {cat.always ? t('alwaysOn') : t('optional')}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">{cat.desc}</p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                onClick={() => setShowDetails((v) => !v)}
                className="mt-2 text-sm text-foreground underline decoration-primary/50 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {showDetails ? t('hideDetails') : t('details')}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => choose('declined')}
                className="border border-primary/40 px-5 py-2 text-sm uppercase tracking-wider text-primary transition-colors hover:border-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {t('decline')}
              </button>
              <button
                onClick={() => choose('accepted')}
                className="btn-lux !px-5 !py-2.5"
              >
                {t('accept')}
              </button>
              <button
                onClick={() => choose('declined')}
                className="text-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                aria-label={tCommon('close')}
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
  )
}
