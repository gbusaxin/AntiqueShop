import { getTranslations } from 'next-intl/server'
import { FavoritesClient } from '@/components/favorites/FavoritesClient'
import { PageHeader } from '@/components/ui/PageHeader'
import type { Locale } from '@/types'
import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'favorites' })
  return pageMetadata({ locale, path: '/favorites', title: t('title'), noindex: true })
}

export default async function FavoritesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'favorites' })

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PageHeader title={t('title')} />
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-5 sm:px-6 md:pb-28 lg:px-8">
        <FavoritesClient locale={locale as Locale} />
      </div>
    </div>
  )
}
