'use client'

import { useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { motion } from 'framer-motion'
import { ShoppingBag, Minus } from 'lucide-react'
import { toast } from 'sonner'
import { Link } from '@/i18n/navigation'
import { useCartStore } from '@/store/cartStore'
import { trackEcommerce } from '@/lib/analytics'
import type { Product } from '@/types'

interface AddToCartButtonProps {
  product: Product
  label: string
}

/**
 * Two layers in one slot: the "in cart" row underneath, the dark add button on top as a curtain.
 * Adding wipes the curtain away to the right and draws the check; removing pulls it back.
 * Transitions only run after the visitor acts, so a piece already in the cart shows its state at once.
 */
export function AddToCartButton({ product, label }: AddToCartButtonProps) {
  const t = useTranslations('product')
  const tCart = useTranslations('cart')
  const { items, addItem, removeItem } = useCartStore()
  // One-off antiques: the cart caps quantity at 1, so a piece is either in the cart or not
  const inCart = items.some((i) => i.product.id === product.id)
  const [acted, setActed] = useState(false)
  const addRef = useRef<HTMLButtonElement>(null)
  const cartLinkRef = useRef<HTMLAnchorElement>(null)

  return (
    <div className="relative h-[3.75rem]">
      <div className="absolute inset-0 flex border border-gold/50 bg-card" inert={!inCart || undefined}>
        <button
          type="button"
          onClick={() => {
            setActed(true)
            removeItem(product.id)
            requestAnimationFrame(() => addRef.current?.focus())
          }}
          className="flex w-14 items-center justify-center border-r border-gold/30 text-gold transition-colors hover:bg-gold/10 hover:text-gold-rich focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-foreground"
          aria-label={tCart('remove')}
        >
          <Minus size={14} aria-hidden="true" />
        </button>
        <Link ref={cartLinkRef} href="/cart" className="group flex flex-1 items-center justify-center gap-3 px-3 outline-offset-[-3px] transition-colors hover:bg-gold/10">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="text-gold-rich">
            <motion.path
              d="M2.5 8.5l3.5 3.5 7.5-8"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={false}
              animate={{ pathLength: inCart ? 1 : 0 }}
              transition={acted ? { duration: 0.6, delay: inCart ? 0.35 : 0, ease: [0.22, 1, 0.36, 1] } : { duration: 0 }}
            />
          </svg>
          <span className="smallcaps text-gold">{t('goToCart')}</span>
        </Link>
      </div>

      <button
        ref={addRef}
        type="button"
        data-testid="add-to-cart"
        data-state={inCart ? 'off' : 'on'}
        data-animate={acted || undefined}
        inert={inCart || undefined}
        onClick={() => {
          setActed(true)
          addItem(product, product.price_eur)
          toast.success(t('addedToCart'))
          trackEcommerce('add_to_cart', {
            value: product.price_eur,
            items: [{ id: product.sku || product.id, name: product.name_en ?? product.name_ru ?? product.slug, price: product.price_eur }],
          })
          requestAnimationFrame(() => cartLinkRef.current?.focus())
        }}
        className="cat-curtain btn-lux group absolute inset-0 w-full max-lg:!px-3"
      >
        <ShoppingBag size={16} aria-hidden="true" className="transition-transform duration-500 ease-lux group-hover:-translate-y-0.5" />
        {label}
      </button>
    </div>
  )
}
