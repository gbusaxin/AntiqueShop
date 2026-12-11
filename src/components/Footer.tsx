'use client'

import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import { useRegionStore } from '@/store/regionStore'
import { REGION_CURRENCIES } from '@/lib/region'
import type { Region } from '@/types'
import { OPEN_COOKIE_SETTINGS } from '@/components/CookieBanner'

const REGIONS: { value: Region; currency: string }[] = [
  { value: 'EU', currency: REGION_CURRENCIES.EU },
  { value: 'UK', currency: REGION_CURRENCIES.UK },
  { value: 'US', currency: REGION_CURRENCIES.US },
  { value: 'CIS', currency: REGION_CURRENCIES.CIS },
  { value: 'OTHER', currency: REGION_CURRENCIES.OTHER },
]

export function Footer() {
  const { region, setRegion } = useRegionStore()
  const currency = region === 'EU' ? REGION_CURRENCIES.EU
    : region === 'UK' ? REGION_CURRENCIES.UK
    : region === 'US' ? REGION_CURRENCIES.US
    : region === 'CIS' ? REGION_CURRENCIES.CIS
    : region === 'OTHER' ? REGION_CURRENCIES.OTHER
    : undefined
  const t = useTranslations('home')
  const tNav = useTranslations('nav')
  const tLegal = useTranslations('legal')
  const tRegion = useTranslations('region')
  const tCookie = useTranslations('cookie')

  const linkClass = 'link-lux text-foreground/80 transition-colors hover:text-foreground'

  return (
    <footer data-testid="site-footer" className="border-t border-gold/15 bg-deep text-muted-foreground">
      <div className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-display text-3xl font-medium tracking-wide text-foreground">
              Vintag<span className="italic text-gold">Empire</span>
            </p>
            <p className="mt-5 max-w-sm text-sm leading-relaxed">
              {t('footerDescription')}
            </p>
            <p className="label-caps num mt-8">Wien · Est. 1987</p>
          </div>

          <div className="lg:col-span-3">
            <p className="label-caps mb-5 border-b border-gold/15 pb-3">{t('footerCollection')}</p>
            <ul className="space-y-3 text-sm">
              <li><Link href="/catalog" className={linkClass}>{t('footerFullCatalog')}</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-4">
            <p className="label-caps mb-5 border-b border-gold/15 pb-3">{t('footerInformation')}</p>
            <ul className="space-y-3 text-sm">
              <li><Link href="/about" className={linkClass}>{t('footerAbout')}</Link></li>
              <li><Link href="/contacts" className={linkClass}>{tNav('contacts')}</Link></li>
              <li><a href="mailto:gbusaxin@gmail.com" className={`break-all ${linkClass}`}>gbusaxin@gmail.com</a></li>
              <li><Link href="/legal/privacy" className={linkClass}>{tLegal('privacy.title')}</Link></li>
              <li><Link href="/legal/offer" className={linkClass}>{tLegal('offer.title')}</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-20 flex flex-col gap-5 border-t border-gold/15 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            <p data-visual="dynamic" className="num text-xs tracking-wide">
              © {new Date().getFullYear()} VintagEmpire. {t('footerRights')}
            </p>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS))}
              className="link-lux min-h-6 text-xs tracking-wide text-foreground/80 hover:text-foreground"
            >
              {tCookie('footerLink')}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="label-caps">{t('footerRegion')}</span>
            <div className="relative">
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value as Region)}
                className="min-h-10 cursor-pointer appearance-none border-0 border-b border-gold/40 bg-transparent py-1.5 pl-0 pr-7 text-xs tracking-wide text-foreground transition-colors hover:border-gold focus:border-gold"
                aria-label={t('footerRegion')}
              >
                {REGIONS.map(({ value, currency }) => (
                  <option key={value} value={value} className="bg-card text-foreground">
                    {tRegion(value)} / {currency}
                  </option>
                ))}
              </select>
              <span aria-hidden="true" className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-[11px] text-gold">▼</span>
            </div>
            <span className="text-xs text-gold">{currency}</span>
          </div>
        </div>

      </div>
    </footer>
  )
}
