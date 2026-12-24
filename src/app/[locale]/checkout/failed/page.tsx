'use client'

import { useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { Link } from '@/i18n/navigation'
import { CabinetPage } from '@/components/ui/CabinetPage'

export default function CheckoutFailedPage() {
  const t = useTranslations('checkout.failed')
  const contactsT = useTranslations('contacts')
  const searchParams = useSearchParams()
  const orderId = searchParams.get('orderId')
  const cancelled = searchParams.get('reason') === 'cancelled'

  // Back from the payment page: close the unpaid payment so the piece is free for a new attempt
  useEffect(() => {
    if (!orderId) return
    fetch('/api/checkout/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId }),
      keepalive: true,
    }).catch(() => {})
  }, [orderId])

  const title = cancelled ? t('cancelledTitle') : t('title')
  return (
    <CabinetPage title={title}>
      <title>{`${title} — VintagEmpire`}</title>
      <p className="text-lg leading-snug">{cancelled ? t('cancelledDescription') : t('description')}</p>
      {!cancelled && <p className="mt-3 text-muted-foreground">{t('instructions')}</p>}
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/checkout" className="btn-lux">{t('tryAgain')}</Link>
        <Link href="/cart" className="btn-ghost">{t('backToCart')}</Link>
      </div>
      <p className="mt-8 text-muted-foreground">
        {t('needHelp')}{' '}
        <Link href="/contacts" className="text-gold underline underline-offset-4">{contactsT('title')}</Link>
      </p>
    </CabinetPage>
  )
}
