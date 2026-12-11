'use client'

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { ProductCard, type ProductCardItem } from '@/components/ProductCard'
import { SkeletonCard } from '@/components/ui/SkeletonCard'
import { createClient } from '@/lib/supabase'
import { getLocalizedField } from '@/lib/getLocalizedField'
import { useCollectionStore } from '@/store/collectionStore'
import { useCollectionHydrated } from '@/store/useStoreHydrated'
import type { Locale } from '@/types'

const CARD_FIELDS = 'id, slug, sku, name_ru, name_en, name_de, images, year_circa, price_eur'
const EASE = [0.22, 1, 0.36, 1] as const

export function FavoritesClient({ locale }: { locale: Locale }) {
  const t = useTranslations('favorites')
  const tHome = useTranslations('home')
  const hydrated = useCollectionHydrated()
  const favorites = useCollectionStore((s) => s.favorites)
  const removeFavorite = useCollectionStore((s) => s.removeFavorite)
  const clearFavorites = useCollectionStore((s) => s.clearFavorites)
  // ids confirmed as still for sale; null = not checked yet (or the check failed → trust the snapshot)
  const [availableIds, setAvailableIds] = useState<Set<string> | null>(null)
  const [fresh, setFresh] = useState<Map<string, ProductCardItem>>(new Map())

  const idsKey = useMemo(() => favorites.map((f) => f.id).sort().join(','), [favorites])

  // Refresh prices / photos and detect pieces that have been sold since they were saved.
  useEffect(() => {
    if (!hydrated || !idsKey) return
    let cancelled = false
    const ids = idsKey.split(',')
    createClient()
      .from('products')
      .select(CARD_FIELDS)
      .in('id', ids)
      .eq('is_available', true)
      .then(({ data, error }) => {
        if (cancelled || error || !data) return
        const rows = data as ProductCardItem[]
        setFresh(new Map(rows.map((row) => [row.id, row])))
        setAvailableIds(new Set(rows.map((row) => row.id)))
      })
    return () => { cancelled = true }
  }, [hydrated, idsKey])

  if (!hydrated) {
    return (
      <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
      </div>
    )
  }

  if (!favorites.length) {
    return (
      <div className="cat-fade grid gap-8 py-16 md:grid-cols-12 md:py-24">
        <div className="md:col-span-7">
          <p className="heading-display text-4xl italic leading-tight text-foreground md:text-5xl">{t('empty')}</p>
        </div>
        <div className="md:col-span-4 md:col-start-9 md:pt-3">
          <p className="max-w-sm text-[15px] leading-relaxed text-muted-foreground">{t('emptyHint')}</p>
          <Link href="/catalog" className="btn-ghost mt-8">{tHome('footerFullCatalog')}</Link>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <p className="font-display text-2xl tabular-nums text-gold">{String(favorites.length).padStart(2, '0')}</p>
        <button type="button" onClick={clearFavorites} className="link-lux text-[11px] uppercase tracking-[0.2em] text-gold">
          {t('clear')}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {favorites.map((saved, i) => {
            const sold = availableIds !== null && !availableIds.has(saved.id)
            const item = fresh.get(saved.id) ?? saved
            return (
              <motion.div
                key={saved.id}
                layout="position"
                exit={{ opacity: 0, transition: { duration: 0.3, ease: EASE } }}
                transition={{ layout: { duration: 0.7, ease: EASE } }}
              >
                {sold ? (
                  <SoldCard item={saved} locale={locale} label={t('unavailable')} removeLabel={t('remove')} onRemove={() => removeFavorite(saved.id)} />
                ) : (
                  <ProductCard product={item} locale={locale} enter={i} />
                )}
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}

function SoldCard({ item, locale, label, removeLabel, onRemove }: {
  item: ProductCardItem
  locale: Locale
  label: string
  removeLabel: string
  onRemove: () => void
}) {
  const name = getLocalizedField(item as unknown as Record<string, string | null | undefined>, 'name', locale)
  return (
    <div className="relative">
      <div className="relative aspect-[4/5] overflow-hidden bg-deep grayscale">
        {item.images?.[0] && <Image src={item.images[0]} alt="" fill sizes="25vw" className="object-cover opacity-60" />}
      </div>
      <p className="mt-5 border-b border-gold/15 pb-2 text-[11px] uppercase tracking-[0.24em] text-muted-foreground">{label}</p>
      <p className="mt-3 line-clamp-2 font-display text-[1.35rem] leading-snug text-muted-foreground line-through decoration-gold/40">{name}</p>
      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel}
        className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center bg-card/90 text-foreground transition-colors hover:text-gold-rich"
      >
        <X size={15} aria-hidden="true" />
      </button>
    </div>
  )
}
