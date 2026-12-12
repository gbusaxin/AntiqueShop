import { getTranslations } from 'next-intl/server'
import { isPlaceholderPage, SiteContentPage } from '@/components/SiteContentPage'
import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'


export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const [seo, t] = await Promise.all([
    getTranslations({ locale, namespace: 'seo' }),
    getTranslations({ locale, namespace: 'legal.offer' }),
  ])
  const title = t('title')
  return pageMetadata({ locale, path: '/legal/offer', title, description: seo('offerDescription'), noindex: await isPlaceholderPage('legal_offer', locale) })
}

export default async function PublicOfferPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'legal.offer' })
  return <SiteContentPage pageKey="legal_offer" locale={locale} defaultTitle={t('title')} />
}
