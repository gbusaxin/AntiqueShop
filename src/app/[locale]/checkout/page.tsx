import { getTranslations } from 'next-intl/server'
import { CheckoutForm } from '@/components/checkout/CheckoutForm'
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
  const t = await getTranslations({ locale, namespace: 'checkout' })
  return pageMetadata({ locale, path: '/checkout', title: t('title'), noindex: true })
}

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'checkout' })

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PageHeader title={t('title')} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14 lg:px-8">
        <CheckoutForm locale={locale as Locale} paymentAvailability={getProviderAvailability()} />
      </div>
    </div>
  )
}
