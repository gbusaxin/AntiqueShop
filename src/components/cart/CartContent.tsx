'use client'

import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { Minus, Plus, Trash2, ShoppingBag } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { MAX_QUANTITY, useCartStore } from '@/store/cartStore'
import { useRegionStore } from '@/store/regionStore'
import { formatPrice } from '@/lib/getPriceForRegion'
import { getLocalizedField } from '@/lib/getLocalizedField'
import { getPaymentProvidersForRegion, type ProviderAvailability } from '@/lib/getPaymentProvidersForRegion'
import type { Locale } from '@/types'

interface CartContentProps {
  locale: Locale
  paymentAvailability: ProviderAvailability
}

export function CartContent({ locale, paymentAvailability }: CartContentProps) {
  const t = useTranslations('cart')
  const checkoutT = useTranslations('checkout')
  const paymentT = useTranslations('payment')
  const { items, totalEur, removeItem, updateQuantity } = useCartStore()
  const { region } = useRegionStore()
  const providers = getPaymentProvidersForRegion(region, paymentAvailability)
  const reduceMotion = useReducedMotion()

  const localeStr = locale === 'ru' ? 'ru-RU' : locale === 'de' ? 'de-DE' : 'en-GB'
  // The row leaves with the button that was pressed: keep keyboard focus in the page, not on <body> (WCAG 2.4.3)
  const remove = (id: string) => {
    removeItem(id)
    document.getElementById('main-content')?.focus({ preventScroll: true })
  }

  if (!items.length) {
    return (
      <div className="flex flex-col items-start gap-8 py-16 md:py-24">
        <div>
          <p className="heading-display text-4xl italic text-foreground md:text-5xl">{t('empty')}</p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
            {t('emptyDescription')}
          </p>
        </div>
        <Link
          href="/catalog"
          className="btn-ghost"
        >
          {t('continueShopping')}
        </Link>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_360px] lg:gap-20">
      <div className="border-t border-gold/20">
        <AnimatePresence initial={false} mode="popLayout">
          {items.map((item) => {
            const name = getLocalizedField(
              item.product as unknown as Record<string, string | null | undefined>,
              'name',
              locale
            )
            return (
              <motion.div
                key={item.product.id}
                data-testid="cart-item"
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                // Leaves behind a clip drawn from the right; the rows below glide up after it
                exit={{ opacity: 0, clipPath: reduceMotion ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)', transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                style={{ clipPath: 'inset(0 0% 0 0)' }}
                className="flex gap-5 border-b border-gold/20 py-6 sm:gap-6"
              >
                <div className="relative h-32 w-24 shrink-0 overflow-hidden bg-deep">
                  {item.product.images?.[0] ? (
                    <Image
                      src={item.product.images[0]}
                      alt={name}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <ShoppingBag size={20} className="text-gold/20" />
                    </div>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 break-words">
                      <Link
                        href={`/catalog/${item.product.slug}`}
                        className="heading-display text-xl leading-snug text-foreground transition-colors hover:text-gold"
                      >
                        {name}
                      </Link>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(item.product.id)}
                      className="-mr-2 -mt-2 flex h-10 w-10 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:text-red-700 dark:hover:text-red-400"
                      aria-label={`${t('remove')}: ${name}`}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-auto flex items-center justify-between">
                    <div className="flex items-center border border-gold/30">
                      <button
                        aria-label={t('decreaseQuantity')}
                        onClick={() =>
                          item.quantity === 1
                            ? remove(item.product.id)
                            : updateQuantity(item.product.id, item.quantity - 1)
                        }
                        className="flex h-8 w-8 items-center justify-center text-muted-foreground transition-colors hover:text-gold-rich"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="num w-8 text-center text-xs text-foreground">{item.quantity}</span>
                      <button
                        aria-label={t('increaseQuantity')}
                        onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                        disabled={item.quantity >= MAX_QUANTITY}
                        className="flex h-8 w-8 items-center justify-center text-muted-foreground transition-colors hover:text-gold-rich disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:text-muted-foreground"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    <p className="num-oldstyle font-serif text-lg text-foreground">
                      {formatPrice(item.priceEur * item.quantity, 'EUR', localeStr)}
                    </p>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>

        <div className="mt-6">
          <Link
            href="/catalog"
            className="link-lux smallcaps text-muted-foreground transition-colors hover:text-foreground"
          >
            ← {t('continueShopping')}
          </Link>
        </div>
      </div>

      <div className="h-fit lg:sticky lg:top-28">
        <div className="border-t border-foreground/80 pt-6">
          <p className="heading-display mb-6 text-2xl text-foreground">{checkoutT('orderSummary')}</p>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('subtotal')}</span>
              <span className="num text-foreground">{formatPrice(totalEur, 'EUR', localeStr)}</span>
            </div>
            <div className="border-t border-gold/20 pt-4">
              <div className="flex items-baseline justify-between">
                <span className="label-caps !text-foreground">{t('total')}</span>
                <span className="num font-serif text-2xl text-foreground">{formatPrice(totalEur, 'EUR', localeStr)}</span>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{checkoutT('shipping_note')}</p>
            </div>
          </div>

          <Link
            href="/checkout"
            className="btn-lux mt-6 w-full !py-5"
          >
            {t('checkout')}
          </Link>

          <div className="mt-8 border-t border-gold/20 pt-4">
            <p className="label-caps mb-2">{t('acceptedPayments')}</p>
            {/* A plain run of names separated by middots, no chips */}
            <div className="flex flex-wrap text-xs leading-relaxed text-muted-foreground [&>span:not(:last-child)]:after:mx-2 [&>span:not(:last-child)]:after:content-['·']">
              {providers.includes('stripe') && (
                <>
                  <span>{paymentT('card')}</span>
                  <span>{paymentT('applePay')}</span>
                  <span>{paymentT('googlePay')}</span>
                  {region === 'EU' && (
                    <>
                      <span>{paymentT('sepa')}</span>
                      <span>{paymentT('klarna')}</span>
                    </>
                  )}
                </>
              )}
              {providers.includes('yookassa') && (
                <>
                  <span>{paymentT('mir')}</span>
                  <span>{paymentT('sbp')}</span>
                  <span>{paymentT('yooMoney')}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
