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
    getTranslations({ locale, namespace: 'legal.privacy' }),
  ])
  const title = t('title')
  return pageMetadata({ locale, path: '/legal/privacy', title, description: seo('privacyDescription'), noindex: await isPlaceholderPage('legal_privacy', locale) })
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'legal.privacy' })
  return <SiteContentPage pageKey="legal_privacy" locale={locale} defaultTitle={t('title')} />
}
