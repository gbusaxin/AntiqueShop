'use client'

import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { ArrowLeft, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Link } from '@/i18n/navigation'
import { useCartStore, type CartItem } from '@/store/cartStore'
import { useCartHydrated } from '@/store/useStoreHydrated'
import { EmptyCart } from '@/components/cart/EmptyCart'
import { useFreshCart } from '@/components/cart/useFreshCart'
import { Piece } from '@/components/ui/Piece'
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
  const commonT = useTranslations('common')
  const checkoutT = useTranslations('checkout')
  const paymentT = useTranslations('payment')
  const { items, totalEur, addItem, removeItem } = useCartStore()
  const hydrated = useCartHydrated()
  useFreshCart(locale)
  const { region } = useRegionStore()
  const providers = getPaymentProvidersForRegion(region, paymentAvailability)
  const reduceMotion = useReducedMotion()

  const localeStr = locale === 'ru' ? 'ru-RU' : locale === 'de' ? 'de-DE' : 'en-GB'
  // The row leaves with the button that was pressed: keep keyboard focus in the page, not on <body> (WCAG 2.4.3)
  const remove = ({ product, priceEur }: CartItem) => {
    removeItem(product.id)
    document.getElementById('main-content')?.focus({ preventScroll: true })
    toast(t('removed'), { duration: 8000, action: { label: commonT('undo'), onClick: () => addItem(product, priceEur) } })
  }

  // Never "empty" to a buyer with pieces in the cart, not even for the moment before the browser has read it
  if (!hydrated) return null
  if (!items.length) return <EmptyCart locale={locale} />

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_360px] lg:gap-20">
      <div>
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
              >
                {/* Every row is a shelf, the piece standing on it */}
                <div className="flex gap-4 sm:gap-8">
                  <div className="stage mt-6 h-32 w-28 shrink-0 self-end sm:h-44 sm:w-44">
                    <Piece photo={item.product.images?.[0]} sizes="176px" />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col pb-5 pt-7 sm:pb-7">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/catalog/${item.product.slug}`} className="min-w-0 break-words text-lg leading-snug transition-colors hover:text-gold sm:text-xl">
                        {name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => remove(item)}
                        className="-mr-2 -mt-2 flex h-10 w-10 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:text-red-700 dark:hover:text-red-400"
                        aria-label={`${t('remove')}: ${name}`}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                    <p className="heading-display mt-auto pt-3 text-2xl sm:text-3xl">{formatPrice(item.priceEur * item.quantity, 'EUR', localeStr)}</p>
                  </div>
                </div>
                <div className="shelf" />
              </motion.div>
            )
          })}
        </AnimatePresence>

        <Link href="/catalog" className="link-lux mt-8 inline-flex items-center gap-2 text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft size={16} aria-hidden="true" /> {t('continueShopping')}
        </Link>
      </div>

      <div className="h-fit lg:sticky lg:top-28 lg:pt-6">
        <div className="band-sky p-6 sm:p-8">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-xl font-medium">{t('total')}</span>
            <span className="heading-display text-4xl">{formatPrice(totalEur, 'EUR', localeStr)}</span>
          </div>
          <p className="mt-4 leading-snug text-muted-foreground">{checkoutT('shipping_note')}</p>

          <Link href="/checkout" className="btn-lux mt-6 w-full !min-h-14 !text-lg">{t('checkout')}</Link>

          <div className="mt-8">
            <p className="mb-1 font-medium">{t('acceptedPayments')}</p>
            {/* A plain run of names separated by commas, no chips */}
            <div className="flex flex-wrap leading-relaxed text-muted-foreground [&>span:not(:last-child)]:after:mr-1.5 [&>span:not(:last-child)]:after:content-[',']">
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
