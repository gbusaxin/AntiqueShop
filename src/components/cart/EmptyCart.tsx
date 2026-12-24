import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { RecentlyViewed } from '@/components/favorites/RecentlyViewed'
import type { Locale } from '@/types'

/** Stands in for the cart, and for the checkout form: there is nothing to order yet */
export function EmptyCart({ locale }: { locale: Locale }) {
  const t = useTranslations('cart')
  return (
    <>
      <div className="py-10 md:py-16">
        <p className="heading-display text-3xl md:text-5xl">{t('empty')}</p>
        <p className="mt-4 max-w-md text-lg leading-snug text-muted-foreground">{t('emptyDescription')}</p>
        <Link href="/catalog" className="btn-lux mt-8">{t('continueShopping')}</Link>
      </div>
      <RecentlyViewed locale={locale} />
    </>
  )
}
