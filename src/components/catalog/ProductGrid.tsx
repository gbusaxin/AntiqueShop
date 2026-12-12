'use client'

import { useTranslations } from 'next-intl'
import { AnimatePresence, motion } from 'framer-motion'
import { ProductCard, type ProductCardItem } from '@/components/ProductCard'
import { SkeletonCard } from '@/components/ui/SkeletonCard'
import type { Locale } from '@/types'

interface ProductGridProps {
  products: ProductCardItem[]
  locale: Locale
  total: number
  loading?: boolean
}

const EASE = [0.22, 1, 0.36, 1] as const
// The lead lot spans two columns and two rows on wide screens: it is drawn at about 40% of the viewport
const LEAD_SIZES = '(max-width: 640px) calc(100vw - 64px), (max-width: 1280px) 50vw, 40vw'

export function ProductGrid({ products, locale, total, loading }: ProductGridProps) {
  const t = useTranslations('catalog')
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-x-8 gap-y-16 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    )
  }

  // A lead lot only when there are enough pieces to fill the column beside it
  const lead = products.length >= 5

  return (
    <div>
      {/* Stays mounted across filter changes so screen readers hear the new count (WCAG 4.1.3) */}
      <p data-visual="dynamic" role="status" className="sr-only">{t('itemCount', { count: total })}</p>
      {/* Cards unveil once on mount (CSS, see .cat-lot); on a filter change the pieces that stay glide
          to their new places, the ones that leave fade, and the new ones unveil */}
      {!products.length ? (
        <div className="border-y border-gold/20 py-24">
          <p className="heading-display max-w-md text-3xl italic text-muted-foreground">{t('noResults')}</p>
        </div>
      ) : (
        <div data-testid="products-grid" className="grid grid-cols-1 gap-x-8 gap-y-16 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false} mode="popLayout">
            {products.map((product, i) => {
              const feature = lead && i === 0
              return (
                <motion.div
                  key={product.id}
                  layout="position"
                  exit={{ opacity: 0, transition: { duration: 0.3, ease: EASE } }}
                  transition={{ layout: { duration: 0.7, ease: EASE } }}
                  className={feature ? 'xl:col-span-2 xl:row-span-2' : undefined}
                >
                  <ProductCard
                    product={product}
                    locale={locale}
                    enter={i}
                    feature={feature}
                    sizes={feature ? LEAD_SIZES : undefined}
                    priority={i === 0}
                  />
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
