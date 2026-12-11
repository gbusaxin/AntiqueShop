'use client'

import { motion } from 'framer-motion'
import { Heart } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ProductCardItem } from '@/components/ProductCard'
import { useCollectionStore } from '@/store/collectionStore'
import { useCollectionHydrated } from '@/store/useStoreHydrated'

export function FavoriteButton({ item, className = 'bg-card/90' }: { item: ProductCardItem; className?: string }) {
  const t = useTranslations('favorites')
  const hydrated = useCollectionHydrated()
  const isFavorite = useCollectionStore((s) => s.favorites.some((fav) => fav.id === item.id))
  const toggleFavorite = useCollectionStore((s) => s.toggleFavorite)
  const active = hydrated && isFavorite

  return (
    <button
      type="button"
      data-testid="favorite-toggle"
      data-active={active || undefined}
      aria-label={active ? t('remove') : t('add')}
      title={active ? t('remove') : t('add')}
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        toggleFavorite(item)
      }}
      className={`relative flex h-10 w-10 items-center justify-center text-foreground transition-[color,transform] duration-300 ease-lux hover:text-gold-rich active:scale-[0.96] ${className}`}
    >
      {/* Feedback only: a short settle on toggle, no particles */}
      <motion.span
        key={active ? 'on' : 'off'}
        initial={hydrated ? { scale: 0.8 } : false}
        animate={{ scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="flex"
      >
        <Heart
          size={16}
          strokeWidth={1.5}
          aria-hidden="true"
          className={active ? 'fill-gold-rich text-gold-rich' : ''}
        />
      </motion.span>
    </button>
  )
}
