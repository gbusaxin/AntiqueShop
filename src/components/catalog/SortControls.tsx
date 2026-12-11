'use client'

import { useId } from 'react'
import { useTranslations } from 'next-intl'
import { ChevronDown } from 'lucide-react'
import { useRouter, usePathname } from '@/i18n/navigation'

const SORT_OPTIONS = [
  { value: 'newest', label: 'newest' },
  { value: 'price_asc', label: 'priceAscending' },
  { value: 'price_desc', label: 'priceDescending' },
]

export function SortControls({ currentSort }: { currentSort: string }) {
  const t = useTranslations('catalog')
  const router = useRouter()
  const pathname = usePathname()
  const id = useId()

  const handleChange = (value: string) => {
    const url = new URL(window.location.href)
    url.searchParams.set('sort', value)
    url.searchParams.delete('page')
    router.push(`${pathname}?${url.searchParams.toString()}`)
  }

  return (
    <div className="flex items-center gap-3">
      <label htmlFor={id} className="shrink-0 text-[11px] uppercase tracking-[0.22em] text-muted-foreground">{t('sort')}</label>
      <span className="relative">
        <select
          id={id}
          value={currentSort}
          onChange={(e) => handleChange(e.target.value)}
          className="min-h-11 cursor-pointer appearance-none border-0 border-b border-gold/40 bg-transparent py-2 pl-0 pr-6 font-display text-[17px] italic text-foreground transition-colors hover:border-gold focus-visible:border-gold"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-card text-foreground not-italic">
              {t(`sortOptions.${opt.label}`)}
            </option>
          ))}
        </select>
        <ChevronDown size={12} aria-hidden="true" className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-gold" />
      </span>
    </div>
  )
}
