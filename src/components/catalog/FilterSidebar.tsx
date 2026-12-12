'use client'

import { useCallback, useId, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter, usePathname } from '@/i18n/navigation'
import * as Checkbox from '@radix-ui/react-checkbox'
import { Check, ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react'


/** An index section: roman numeral, small caps label, hairline beneath — like a printed catalogue's contents */
function FilterGroup({
  numeral,
  label,
  children,
}: {
  numeral: string
  label: string
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(true)
  return (
    <div className="border-b border-gold/15 pb-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="group flex w-full items-baseline gap-3 py-3 text-left smallcaps text-foreground transition-colors hover:text-gold"
      >
        <span aria-hidden="true" className="w-5 font-display text-[0.9375rem] normal-case italic tracking-normal text-gold">{numeral}</span>
        <span className="flex-1">{label}</span>
        <ChevronDown size={12} aria-hidden="true" className={`self-center text-gold/70 transition-transform duration-500 ease-lux ${open ? 'rotate-180' : ''}`} />
      </button>
      <div className={`grid transition-[grid-template-rows,opacity] duration-500 ease-lux ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className="overflow-hidden" inert={!open || undefined}>
          <div className="pb-2 pl-8 pt-1">{children}</div>
        </div>
      </div>
    </div>
  )
}

function CheckItem({
  label,
  checked,
  onCheckedChange,
}: {
  label: string
  checked: boolean
  onCheckedChange: (v: boolean) => void
}) {
  const id = useId()
  return (
    <div className="group/item flex items-center gap-3 py-[5px]">
      <Checkbox.Root
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className="peer flex h-3.5 w-3.5 shrink-0 items-center justify-center border border-gold/60 transition-[background-color,border-color] duration-300 hover:border-gold data-[state=checked]:border-gold-rich data-[state=checked]:bg-gold-rich"
      >
        <Checkbox.Indicator>
          <Check size={9} strokeWidth={3} className="text-[var(--bg)]" />
        </Checkbox.Indicator>
      </Checkbox.Root>
      <label
        htmlFor={id}
        className="cursor-pointer font-display text-[1.0625rem] leading-tight text-muted-foreground transition-[color,transform] duration-500 ease-lux hover:text-foreground peer-data-[state=checked]:translate-x-0.5 peer-data-[state=checked]:italic peer-data-[state=checked]:text-foreground"
      >
        {label}
      </label>
    </div>
  )
}

interface FilterSidebarProps {
  selectedMaterials: string[]
  /** Materials of the current category's pieces; the filter shows only when there is a choice */
  materialOptions: string[]
  priceMin: number
  priceMax: number
  categorySlug: string
  search: string
}

export function FilterSidebar({
  selectedMaterials,
  materialOptions,
  priceMin,
  priceMax,
  categorySlug,
  search,
}: FilterSidebarProps) {
  const t = useTranslations('catalog')
  const common = useTranslations('common')
  const router = useRouter()
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const panelId = useId()
  const [priceFrom, setPriceFrom] = useState(priceMin ? String(priceMin) : '')
  const [priceTo, setPriceTo] = useState(priceMax ? String(priceMax) : '')
  const [searchInput, setSearchInput] = useState(search)

  const updateParam = useCallback(
    (key: string, value: string | string[] | null) => {
      const url = new URL(window.location.href)
      url.searchParams.delete(key)
      url.searchParams.delete('page')
      if (value) {
        if (Array.isArray(value)) {
          value.forEach((v) => url.searchParams.append(key, v))
        } else {
          url.searchParams.set(key, value)
        }
      }
      router.push(`${pathname}?${url.searchParams.toString()}`)
    },
    [router, pathname]
  )

  const toggleMaterial = (mat: string) => {
    const next = selectedMaterials.includes(mat)
      ? selectedMaterials.filter((m) => m !== mat)
      : [...selectedMaterials, mat]
    updateParam('material', next.length ? next : null)
  }

  const materials = materialOptions
    .map((value) => ({ value, label: t.has(`materials.${value}`) ? t(`materials.${value}`) : value }))
    .sort((a, b) => a.label.localeCompare(b.label))
  const showMaterials = materials.length > 1 || selectedMaterials.length > 0

  const filterCount = selectedMaterials.length +
    (priceMin > 0 || priceMax > 0 ? 1 : 0) +
    (categorySlug ? 1 : 0) + (search ? 1 : 0)
  const hasFilters = filterCount > 0

  const clearAll = () => {
    router.push(pathname)
    setPriceFrom('')
    setPriceTo('')
    setSearchInput('')
  }

  const FiltersContent = (
    <div className="flex flex-col border-t border-gold/25">
      {hasFilters && (
        <button
          type="button"
          onClick={clearAll}
          className="link-lux mb-3 flex items-center gap-2 self-start smallcaps text-gold"
        >
          <X size={10} aria-hidden="true" /> {t('clearAllFilters')}
        </button>
      )}

      <FilterGroup numeral="I" label={common('search')}>
        <form role="search" className="relative" onSubmit={(event) => { event.preventDefault(); updateParam('search', searchInput.trim() || null) }}>
          <input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder={t('searchPlaceholder')} aria-label={t('searchPlaceholder')} className="field-lux !pr-11" />
          <button
            type="submit"
            aria-label={common('search')}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-gold transition-colors hover:text-gold-rich"
          >
            <Search size={14} aria-hidden="true" />
          </button>
        </form>
      </FilterGroup>


      {showMaterials && (
        <FilterGroup numeral="II" label={t('filters.material')}>
          {materials.map(({ value, label }) => (
            <CheckItem
              key={value}
              label={label}
              checked={selectedMaterials.includes(value)}
              onCheckedChange={() => toggleMaterial(value)}
            />
          ))}
        </FilterGroup>
      )}

      <FilterGroup numeral={showMaterials ? 'III' : 'II'} label={t('priceCurrency', { currency: 'EUR' })}>
        <div className="grid grid-cols-2 gap-2 pb-3">
          <input type="number" min="0" aria-label={t('minimumPrice')} placeholder={t('min')} value={priceFrom} onChange={(e) => setPriceFrom(e.target.value)} onBlur={() => updateParam('price_min', priceFrom || null)} className="field-lux" />
          <input type="number" min="0" aria-label={t('maximumPrice')} placeholder={t('max')} value={priceTo} onChange={(e) => setPriceTo(e.target.value)} onBlur={() => updateParam('price_max', priceTo || null)} className="field-lux" />
        </div>
      </FilterGroup>
    </div>
  )

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen((v) => !v)}
        aria-expanded={mobileOpen}
        aria-controls={panelId}
        className="flex min-h-11 items-center gap-3 smallcaps text-foreground lg:hidden"
      >
        <SlidersHorizontal size={14} aria-hidden="true" className="text-gold" />
        {hasFilters ? t('filterCount', { count: filterCount }) : t('filtersTitle')}
        <ChevronDown size={12} aria-hidden="true" className={`text-gold/70 transition-transform duration-500 ease-lux ${mobileOpen ? 'rotate-180' : ''}`} />
      </button>

      <div id={panelId} className={`grid transition-[grid-template-rows] duration-500 ease-lux lg:hidden ${mobileOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="overflow-hidden" inert={!mobileOpen || undefined}>
          <div className="pt-4">{FiltersContent}</div>
        </div>
      </div>

      <div className="hidden lg:block">{FiltersContent}</div>
    </>
  )
}
