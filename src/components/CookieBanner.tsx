'use client'

import { useState, useEffect, useRef } from 'react'
import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'

const COOKIE_KEY = 'cookie_consent'
/** Dispatched by the footer's "Cookie settings" link to reopen the choices */
export const OPEN_COOKIE_SETTINGS = 'cookie-settings-open'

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
  const bannerRef = useRef<HTMLDivElement>(null)
  const open = consent === null || showChoices

  useEffect(() => {
    // localStorage is the source of truth in the browser (the cookie may be missing on old visits)
    const stored = localStorage.getItem(COOKIE_KEY)
    setConsent(stored === 'accepted' || stored === 'declined' ? stored : null)

    function onStorageChange(e: StorageEvent) {
      if (e.key !== COOKIE_KEY) return
      setConsent(e.newValue === 'accepted' || e.newValue === 'declined' ? e.newValue : null)
    }

    const onOpen = () => setShowChoices(true)

    window.addEventListener('storage', onStorageChange)
    window.addEventListener(OPEN_COOKIE_SETTINGS, onOpen)
    return () => {
      window.removeEventListener('storage', onStorageChange)
      window.removeEventListener(OPEN_COOKIE_SETTINGS, onOpen)
    }
  }, [])

  function choose(consent: 'accepted' | 'declined') {
    localStorage.setItem(COOKIE_KEY, consent)
    document.cookie = `${COOKIE_KEY}=${consent}; max-age=${60 * 60 * 24 * 365}; path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`
    setConsent(consent)
    setShowChoices(false)
    window.dispatchEvent(new CustomEvent('cookie-consent-changed', { detail: { consent } }))
  }

  // Tell the page how tall the banner is, so focus scrolled into view stops above it (globals.css, WCAG 2.4.11)
  useEffect(() => {
    const banner = bannerRef.current
    if (!open || !banner) return
    const root = document.documentElement
    const observer = new ResizeObserver(() => root.style.setProperty('--cookie-banner-h', `${banner.offsetHeight}px`))
    observer.observe(banner)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--cookie-banner-h')
    }
  }, [open])

  // Once chosen, the banner is gone; the footer's "Cookie settings" link reopens it
  if (!open) return null

  return (
      <div
        ref={bannerRef}
        role="region"
        aria-label={t('footerLink')}
        className="hero-rise fixed bottom-0 left-0 right-0 z-[100] border-t border-gold/30 bg-card text-foreground"
      >
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 sm:py-5 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:gap-4 sm:items-center sm:justify-between">
            <div className="flex-1 sm:pr-4">
              <p className="max-w-[68ch] text-sm leading-snug text-foreground sm:leading-relaxed">
                {t.rich('disclosure', {
                  privacy: (chunks) => (
                    <Link href="/legal/privacy" className="underline decoration-gold/50 underline-offset-4 transition-colors hover:decoration-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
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
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-4 border-t border-gold/15 pt-4 sm:grid-cols-3">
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
                        <div key={cat.name}>
                          <div className="flex items-center justify-between">
                            <span className="label-caps !text-foreground">
                              {cat.name}
                            </span>
                            <span className="text-sm text-muted-foreground">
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
                type="button"
                aria-expanded={showDetails}
                onClick={() => setShowDetails((v) => !v)}
                className="mt-1 min-h-6 text-sm sm:mt-2 text-foreground underline decoration-gold/50 underline-offset-4 transition-colors hover:decoration-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {showDetails ? t('hideDetails') : t('details')}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => choose('declined')}
                className="btn-ghost !px-5 !py-2.5"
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
                className="flex h-10 w-10 items-center justify-center text-foreground transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                aria-label={tCommon('close')}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
  )
}
