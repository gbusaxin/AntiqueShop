'use client'

import { useTranslations } from 'next-intl'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from '@/i18n/navigation'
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

export function ProductGrid({ products, locale, total, loading }: ProductGridProps) {
  const t = useTranslations('catalog')
  const tHome = useTranslations('home')
  if (loading) {
    return (
      <div className="shelves">
        {Array.from({ length: 8 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    )
  }

  return (
    <div>
      {/* Stays mounted across filter changes so screen readers hear the new count (WCAG 4.1.3) */}
      <p data-visual="dynamic" role="status" className="sr-only">{t('itemCount', { count: total })}</p>
      {/* Pieces are set down once on mount (.set-down in globals.css); on a filter change the ones that stay glide
          to their new places, the ones that leave fade, and the new ones are set down */}
      {!products.length ? (
        <div className="border-t border-gold/20 py-10 md:py-16">
          <p className="heading-display max-w-2xl text-3xl md:text-5xl">{t('noResults')}</p>
          <Link href="/catalog" className="btn-lux mt-8">{tHome('footerFullCatalog')}</Link>
        </div>
      ) : (
        <div data-testid="products-grid" className="shelves">
          <AnimatePresence initial={false} mode="popLayout">
            {products.map((product, i) => (
              <motion.div
                key={product.id}
                layout="position"
                exit={{ opacity: 0, transition: { duration: 0.3, ease: EASE } }}
                transition={{ layout: { duration: 0.7, ease: EASE } }}
              >
                <ProductCard product={product} locale={locale} enter={i} priority={i < 4} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
