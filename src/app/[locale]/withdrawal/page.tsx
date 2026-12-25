import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/ui/PageHeader'
import { WithdrawalForm } from '@/components/withdrawal/WithdrawalForm'
import { Link } from '@/i18n/navigation'
import { pageMetadata } from '@/lib/seo'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'withdrawal' })
  return pageMetadata({ locale, path: '/withdrawal', title: t('title'), description: t('intro'), noindex: true })
}

export default async function WithdrawalPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'withdrawal' })
  return (
    <div className="min-h-screen bg-background text-foreground">
      <PageHeader title={t('title')} />
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6 md:pt-14 lg:px-8">
        <div className="max-w-xl">
          <WithdrawalForm>
            <p className="text-lg leading-snug">{t('intro')}</p>
            <p className="mb-10 mt-3 text-muted-foreground">
              {t.rich('terms', {
                offer: (chunks) => <Link href="/legal/offer" className="text-gold underline underline-offset-4">{chunks}</Link>,
              })}
            </p>
          </WithdrawalForm>
        </div>
      </div>
    </div>
  )
}
