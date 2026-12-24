import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { createClient } from '@/lib/supabaseServer'
import { formatPrice } from '@/lib/getPriceForRegion'
import { getLocalizedField } from '@/lib/getLocalizedField'
import { PageHeader } from '@/components/ui/PageHeader'
import { Piece } from '@/components/ui/Piece'
import type { Locale, Order } from '@/types'
import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'account.orders' })
  return pageMetadata({ locale, path: '/account/orders', title: t('title'), noindex: true })
}

export default async function AccountOrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const { locale } = await params
  const { page: pageParam } = await searchParams
  const page = pageParam && /^\d{1,6}$/.test(pageParam) ? Math.max(1, Number(pageParam)) : 1
  const pageSize = 10
  const t = await getTranslations({ locale, namespace: 'account.orders' })
  const statusT = await getTranslations({ locale, namespace: 'orders.status' })
  const commonT = await getTranslations({ locale, namespace: 'common' })

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect(`/${locale}/auth/login`)
  }

  const { data: orders, count, error } = await supabase
    .from('orders')
    .select('id, created_at, total_eur, status, items:order_items(id, price_eur, quantity, product_snapshot, product:products(name_en, name_ru, name_de, images))', { count: 'exact' })
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)
  if (error) throw error

  const typedOrders = (orders ?? []) as unknown as Order[]
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize))
  if (page > totalPages) redirect(`/${locale}/account/orders?page=${totalPages}`)
  const localeStr = locale === 'ru' ? 'ru-RU' : locale === 'de' ? 'de-DE' : 'en-GB'

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PageHeader title={t('title')} />
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 md:pt-14 lg:px-8">
        {!typedOrders.length ? (
          <div className="flex flex-col items-start gap-8 py-10 md:py-16">
            <p className="heading-display text-3xl md:text-5xl">{t('empty')}</p>
            <Link
              href="/catalog"
              className="btn-ghost"
            >
              {t('browseCatalog')}
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {typedOrders.map((order) => (
              <div key={order.id} className="border border-gold/15 p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gold/10 pb-4">
                  <div>
                    <p className="smallcaps text-muted-foreground">
                      {t('orderNumber')}
                    </p>
                    <p className="mt-1 font-mono text-sm text-foreground">
                      {t('orderShortRef', { number: order.id.slice(0, 8).toUpperCase() })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="smallcaps text-muted-foreground">
                      {t('date')}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {new Intl.DateTimeFormat(localeStr, { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(order.created_at))}
                    </p>
                  </div>
                  <div>
                    <p className="smallcaps text-muted-foreground">
                      {t('total')}
                    </p>
                    <p className="mt-1 font-medium">
                      {formatPrice(order.total_eur, 'EUR', localeStr)}
                    </p>
                  </div>
                  <div className="flex items-start">
                    <span className={`smallcaps ${order.status === 'cancelled' || order.status === 'refunded' ? 'text-red-700 dark:text-red-400' : 'text-gold'}`}>
                      {statusT.has(order.status) ? statusT(order.status) : t('unknownStatus')}
                    </span>
                  </div>
                </div>

                {order.items?.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-3">
                    {order.items.slice(0, 3).map((item) => (
                      <div key={item.id} className="flex items-center gap-2">
                        {item.product?.images?.[0] && <span className="stage h-14 w-14 shrink-0"><Piece photo={item.product.images[0]} sizes="56px" /></span>}
                        <div>
                          <p className="text-[0.9375rem] text-muted-foreground line-clamp-1">
                            {(item.product && getLocalizedField(item.product as unknown as Record<string, string | null | undefined>, 'name', locale as Locale)) || item.product_snapshot?.name || commonT('item')}
                          </p>
                          <p className="text-[0.9375rem] text-muted-foreground">
                            {formatPrice(item.price_eur, 'EUR', localeStr)} × {item.quantity}
                          </p>
                        </div>
                      </div>
                    ))}
                    {order.items.length > 3 && (
                      <p className="self-center text-[0.9375rem] text-muted-foreground">
                        {t('moreItems', { count: order.items.length - 3 })}
                      </p>
                    )}
                  </div>
                )}
                <Link href={`/account/orders/${order.id}`} className="mt-4 inline-flex items-center gap-1.5 text-sm text-gold-rich underline underline-offset-4 hover:text-gold">
                  {t('viewDetails')} <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        )}
        {totalPages > 1 && (
          <nav aria-label={t('pagination')} className="mt-8 flex items-center justify-center gap-4 text-sm">
            {page > 1 && <Link href={`/account/orders?page=${page - 1}`} className="inline-flex items-center gap-1.5 text-gold-rich hover:underline"><ArrowLeft size={14} aria-hidden="true" /> {t('previous')}</Link>}
            <span>{t('pageOf', { page, total: totalPages })}</span>
            {page < totalPages && <Link href={`/account/orders?page=${page + 1}`} className="inline-flex items-center gap-1.5 text-gold-rich hover:underline">{t('next')} <ArrowRight size={14} aria-hidden="true" /></Link>}
          </nav>
        )}
      </div>
    </div>
  )
}
