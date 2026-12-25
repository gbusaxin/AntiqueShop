import { getTranslations } from 'next-intl/server'
import { CartContent } from '@/components/cart/CartContent'
import { PageHeader } from '@/components/ui/PageHeader'
import { getProviderAvailability } from '@/lib/paymentConfig'
import type { Locale } from '@/types'
import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'cart' })
  return pageMetadata({ locale, path: '/cart', title: t('title'), noindex: true })
}

export default async function CartPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'cart' })

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PageHeader title={t('title')} />
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-4 sm:px-6 md:pb-28 lg:px-8">
        <CartContent locale={locale as Locale} paymentAvailability={await getProviderAvailability()} />
      </div>
    </div>
  )
}
