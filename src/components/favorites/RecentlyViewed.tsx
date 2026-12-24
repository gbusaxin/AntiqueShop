'use client'

import { useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { ProductCard, type ProductCardItem } from '@/components/ProductCard'
import { useCollectionStore } from '@/store/collectionStore'
import { useCollectionHydrated } from '@/store/useStoreHydrated'
import type { Locale } from '@/types'

/** The pieces this visitor opened recently. On a product page: records that piece (`current`) and shows the others. */
export function RecentlyViewed({ current, locale }: { current?: ProductCardItem; locale: Locale }) {
  const t = useTranslations('favorites')
  const hydrated = useCollectionHydrated()
  const recent = useCollectionStore((s) => s.recent)
  const pushRecent = useCollectionStore((s) => s.pushRecent)

  // Wait for hydration, otherwise the stored list would overwrite this push.
  useEffect(() => {
    if (hydrated && current) pushRecent(current)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- record once per product id
  }, [hydrated, current?.id])

  const others = recent.filter((item) => item.id !== current?.id).slice(0, 4)
  if (!hydrated || !others.length) return null

  return (
    <section className="mt-28 border-t border-gold/15 pt-20">
      <h2 className="heading-display mb-12 text-4xl text-foreground md:text-5xl">{t('recentlyViewed')}</h2>
      <div className="shelves">
        {others.map((item) => (
          <ProductCard key={item.id} product={item} locale={locale} />
        ))}
      </div>
    </section>
  )
}
