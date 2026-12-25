'use client'

import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import { ChevronDown } from 'lucide-react'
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
  const tWithdrawal = useTranslations('withdrawal')
  const tRegion = useTranslations('region')
  const tCookie = useTranslations('cookie')

  const linkClass = 'link-lux'

  return (
    <footer data-testid="site-footer" className="band-cobalt">
      <div className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 md:pt-20 lg:px-8">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
          <p className="heading-display text-[clamp(2.65rem,13.4vw,3.25rem)] sm:text-[clamp(3.25rem,9vw,6.5rem)]">VintagEmpire</p>
          <ul className="grid gap-x-12 gap-y-3 text-[1.0625rem] sm:grid-cols-2">
            <li><Link href="/catalog" className={linkClass}>{tNav('catalog')}</Link></li>
            <li><Link href="/about" className={linkClass}>{tNav('about')}</Link></li>
            <li><Link href="/contacts" className={linkClass}>{tNav('contacts')}</Link></li>
            <li><a href="mailto:gbusaxin@gmail.com" className={`break-all ${linkClass}`}>gbusaxin@gmail.com</a></li>
            <li><Link href="/legal/offer" className={linkClass}>{tLegal('offer.title')}</Link></li>
            <li><Link href="/legal/privacy" className={linkClass}>{tLegal('privacy.title')}</Link></li>
            {/* A button on every page: EU law wants it to stand out from the other links */}
            <li className="mt-3 sm:col-span-2"><Link href="/withdrawal" className="btn-ghost">{tWithdrawal('title')}</Link></li>
          </ul>
        </div>

        <div className="mt-14 flex flex-col gap-5 border-t border-foreground/15 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            <p data-visual="dynamic" className="num text-[0.9375rem]">
              © {new Date().getFullYear()} VintagEmpire
            </p>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS))}
              className="link-lux min-h-6 text-[0.9375rem]"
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
                className="min-h-10 cursor-pointer appearance-none border-0 border-b border-gold/60 bg-transparent py-1.5 pl-0 pr-7 text-[0.9375rem] text-foreground transition-colors hover:border-gold focus:border-gold"
                aria-label={t('footerRegion')}
              >
                {REGIONS.map(({ value, currency }) => (
                  <option key={value} value={value} className="bg-card text-foreground">
                    {tRegion(value)} / {currency}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} aria-hidden="true" className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-gold" />
            </div>
            <span className="text-[0.9375rem] text-gold">{currency}</span>
          </div>
        </div>

      </div>
    </footer>
  )
}
