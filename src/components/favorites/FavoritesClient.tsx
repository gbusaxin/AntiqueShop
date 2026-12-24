'use client'

import { useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { toast } from 'sonner'
import { Link } from '@/i18n/navigation'
import { ProductCard, type ProductCardItem } from '@/components/ProductCard'
import { RecentlyViewed } from '@/components/favorites/RecentlyViewed'
import { Piece } from '@/components/ui/Piece'
import { SkeletonCard } from '@/components/ui/SkeletonCard'
import { createClient } from '@/lib/supabase'
import { getLocalizedField } from '@/lib/getLocalizedField'
import { useCollectionStore } from '@/store/collectionStore'
import { useCollectionHydrated } from '@/store/useStoreHydrated'
import type { Locale } from '@/types'

const CARD_FIELDS = 'id, slug, sku, name_ru, name_en, name_de, images, year_circa, material, price_eur'
const EASE = [0.22, 1, 0.36, 1] as const

export function FavoritesClient({ locale }: { locale: Locale }) {
  const t = useTranslations('favorites')
  const tHome = useTranslations('home')
  const tCommon = useTranslations('common')
  const hydrated = useCollectionHydrated()
  const favorites = useCollectionStore((s) => s.favorites)
  const removeFavorite = useCollectionStore((s) => s.removeFavorite)
  const replaceFavorites = useCollectionStore((s) => s.replaceFavorites)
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
      <div className="shelves">
        {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
      </div>
    )
  }

  if (!favorites.length) {
    return (
      <div className="cat-fade">
        <div className="py-10 md:py-16">
          <p className="heading-display text-3xl md:text-5xl">{t('empty')}</p>
          <p className="mt-4 max-w-md text-lg leading-snug text-muted-foreground">{t('emptyHint')}</p>
          <Link href="/catalog" className="btn-lux mt-8">{tHome('footerFullCatalog')}</Link>
        </div>
        <RecentlyViewed locale={locale} />
      </div>
    )
  }

  const clear = () => {
    clearFavorites()
    toast(t('cleared'), { duration: 8000, action: { label: tCommon('undo'), onClick: () => replaceFavorites(favorites) } })
  }

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button type="button" onClick={clear} className="link-lux py-2 text-muted-foreground transition-colors hover:text-foreground">
          {t('clear')}
        </button>
      </div>

      <div className="shelves">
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
      <div className="stage aspect-square opacity-45 grayscale">
        <Piece photo={item.images?.[0]} sizes="(max-width: 768px) 46vw, 23vw" />
      </div>
      <div className="shelf" />
      <div className="pr-4 pt-3 text-muted-foreground sm:pr-6 sm:pt-4">
        <p className="pr-10 text-lg font-medium leading-snug">{label}</p>
        <p className="mt-1.5 line-clamp-3 leading-snug">{name}</p>
      </div>
      {/* Where the other cards have their heart */}
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-square">
        <button
          type="button"
          onClick={onRemove}
          aria-label={`${removeLabel}: ${name}`}
          className="pointer-events-auto absolute right-0 top-full mt-3 flex h-10 w-10 items-center justify-center transition-colors hover:text-gold sm:right-3"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
