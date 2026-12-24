'use client'

import { useEffect, useId, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter, usePathname } from '@/i18n/navigation'
import * as Checkbox from '@radix-ui/react-checkbox'
import { Check, ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react'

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
    <div className="flex items-center gap-2.5">
      <Checkbox.Root
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className="peer flex h-[1.125rem] w-[1.125rem] shrink-0 items-center justify-center border border-gold/60 bg-card transition-[background-color,border-color] duration-300 hover:border-gold data-[state=checked]:border-gold data-[state=checked]:bg-gold"
      >
        <Checkbox.Indicator>
          <Check size={12} strokeWidth={3} aria-hidden="true" className="text-[var(--bg)]" />
        </Checkbox.Indicator>
      </Checkbox.Root>
      <label
        htmlFor={id}
        className="cursor-pointer py-2.5 leading-tight"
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
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const [priceFrom, setPriceFrom] = useState(priceMin ? String(priceMin) : '')
  const [priceTo, setPriceTo] = useState(priceMax ? String(priceMax) : '')
  const [searchInput, setSearchInput] = useState(search)

  // Another category, a link or "back" changes the address: the fields must not go on showing the old filter
  useEffect(() => setSearchInput(search), [search])
  useEffect(() => setPriceFrom(priceMin ? String(priceMin) : ''), [priceMin])
  useEffect(() => setPriceTo(priceMax ? String(priceMax) : ''), [priceMax])

  /** Sets the given parameters (an empty value removes one) and goes back to the first page */
  const apply = (changes: Record<string, string | string[]>) => {
    const url = new URL(window.location.href)
    url.searchParams.delete('page')
    for (const [key, value] of Object.entries(changes)) {
      url.searchParams.delete(key)
      for (const item of [value].flat()) if (item) url.searchParams.append(key, item)
    }
    if (url.search !== window.location.search) router.push(`${pathname}${url.search}`)
  }
  const applyFields = () => apply({ search: searchInput.trim(), price_min: priceFrom, price_max: priceTo })

  const toggleMaterial = (material: string) =>
    apply({ material: selectedMaterials.includes(material) ? selectedMaterials.filter((m) => m !== material) : [...selectedMaterials, material] })

  const materials = materialOptions
    .map((value) => ({ value, label: t.has(`materials.${value}`) ? t(`materials.${value}`) : value }))
    .sort((a, b) => a.label.localeCompare(b.label))
  const showMaterials = materials.length > 1 || selectedMaterials.length > 0

  const filterCount = selectedMaterials.length + (priceMin > 0 || priceMax > 0 ? 1 : 0) + (search ? 1 : 0)

  // The category is where the visitor is, not a filter: it stays
  const clearAll = () => {
    router.push(categorySlug ? `${pathname}?category=${encodeURIComponent(categorySlug)}` : pathname)
    setPriceFrom('')
    setPriceTo('')
    setSearchInput('')
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex min-h-11 items-center gap-2.5 font-medium lg:hidden"
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        {filterCount ? t('filterCount', { count: filterCount }) : t('filtersTitle')}
        <ChevronDown size={14} aria-hidden="true" className={`transition-transform duration-500 ease-lux ${open ? 'rotate-180' : ''}`} />
      </button>

      <div id={panelId} className={`${open ? 'flex' : 'hidden'} order-last basis-full flex-wrap items-center gap-x-6 gap-y-3 py-4 lg:order-none lg:flex lg:flex-1 lg:basis-0 lg:py-0`}>
        <form role="search" className="flex flex-wrap items-center gap-3 max-sm:w-full" onSubmit={(event) => { event.preventDefault(); applyFields() }}>
          <div className="relative w-full sm:w-64">
            <input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder={t('searchPlaceholder')} aria-label={t('searchPlaceholder')} className="field-lux !pr-11" />
            <button
              type="submit"
              aria-label={common('search')}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-gold transition-colors hover:text-foreground"
            >
              <Search size={16} aria-hidden="true" />
            </button>
          </div>
          <span aria-hidden="true" className="text-muted-foreground sm:pl-3">{t('priceCurrency', { currency: 'EUR' })}</span>
          <input type="number" min="0" aria-label={t('minimumPrice')} placeholder={t('min')} value={priceFrom} onChange={(event) => setPriceFrom(event.target.value)} onBlur={applyFields} className="field-lux !w-24" />
          <input type="number" min="0" aria-label={t('maximumPrice')} placeholder={t('max')} value={priceTo} onChange={(event) => setPriceTo(event.target.value)} onBlur={applyFields} className="field-lux !w-24" />
        </form>

        {showMaterials && (
          <div role="group" aria-label={t('filters.material')} className="flex flex-wrap gap-x-6">
            {materials.map(({ value, label }) => (
              <CheckItem key={value} label={label} checked={selectedMaterials.includes(value)} onCheckedChange={() => toggleMaterial(value)} />
            ))}
          </div>
        )}

        {filterCount > 0 && (
          <button type="button" onClick={clearAll} className="group flex min-h-11 items-center gap-1.5 text-gold">
            <X size={14} aria-hidden="true" /> <span className="link-lux">{t('clearAllFilters')}</span>
          </button>
        )}
      </div>
    </>
  )
}
