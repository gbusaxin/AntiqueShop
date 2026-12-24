import { cache } from 'react'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { TransitionLink } from '@/components/transitions/ViewTransitions'
import { MessageCircle } from 'lucide-react'
import { createAdminClient, createClient } from '@/lib/supabaseServer'
import { localizedUrl, NO_INDEX, pageMetadata } from '@/lib/seo'
import { breadcrumbJsonLd, productJsonLd } from '@/lib/structuredData'
import { getLocalizedField } from '@/lib/getLocalizedField'
import { formatPrice, getPriceForRegion } from '@/lib/getPriceForRegion'
import { getExchangeRates } from '@/lib/exchangeRates'
import { getCookieRegion, getRegionFromHeaders, REGION_CURRENCIES } from '@/lib/region'
import { PhotoGallery } from '@/components/product/PhotoGallery'
import { formatYear } from '@/lib/formatYear'
import { AddToCartButton } from '@/components/product/AddToCartButton'
import { ViewTracker } from '@/components/product/ViewTracker'
import { ProductViewEvent } from '@/components/analytics/ProductViewEvent'
import { RecentlyViewed } from '@/components/favorites/RecentlyViewed'
import { FavoriteButton } from '@/components/favorites/FavoriteButton'
import { ProductCard, type ProductCardItem } from '@/components/ProductCard'
import { JsonLd } from '@/components/JsonLd'
import { cookies, headers } from 'next/headers'
import type { Product, Locale, Region } from '@/types'
import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

/** Country is stored as an ISO code by the Etsy import; older free-text values are shown as is. */
function countryName(value: string | null, locale: string): string | null {
  if (!value || !/^[A-Z]{2}$/.test(value)) return value
  try {
    return new Intl.DisplayNames([locale], { type: 'region' }).of(value) ?? value
  } catch {
    return value
  }
}

const regionCurrencies = new Map(Object.entries(REGION_CURRENCIES))

type ProductWithCategory = Product & {
  categories: { slug: string; name_ru: string | null; name_en: string | null; name_de: string | null } | null
}

/**
 * A listed piece, or a sold one (its page stays reachable for old links and ads, marked as sold).
 * Pieces hidden by the shop for other reasons are not shown.
 */
const getProduct = cache(async (slug: string): Promise<{ product: ProductWithCategory; sold: boolean } | null> => {
  const supabase = createAdminClient()
  const { data } = await supabase
    .from('products')
    .select('id, slug, sku, category_id, name_ru, name_en, name_de, description_ru, description_en, description_de, provenance_ru, provenance_en, provenance_de, material, size, country_of_origin, year_circa, price_eur, price_override, images, is_available, categories(slug, name_ru, name_en, name_de)')
    .eq('slug', slug)
    .maybeSingle()
  if (!data) return null
  const product = data as unknown as ProductWithCategory
  if (product.is_available) return { product, sold: false }

  const { count } = await supabase
    .from('order_items')
    .select('id, orders!inner(status)', { count: 'exact', head: true })
    .eq('product_id', product.id)
    .in('orders.status', ['paid', 'shipped', 'completed'])
  return count ? { product, sold: true } : null
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  const [t, seo, catalog] = await Promise.all([
    getTranslations({ locale, namespace: 'product' }),
    getTranslations({ locale, namespace: 'seo' }),
    getTranslations({ locale, namespace: 'catalog' }),
  ])
  const found = await getProduct(slug)
  if (!found) return { title: t('title'), robots: NO_INDEX }

  const { product, sold } = found
  const record = product as unknown as Record<string, string | null | undefined>
  const name = getLocalizedField(record, 'name', locale as Locale)
  const material = product.material && catalog.has(`materials.${product.material}`) ? catalog(`materials.${product.material}`) : product.material
  const details = [product.year_circa ? formatYear(product.year_circa, locale, true) : null, material].filter(Boolean).join(', ')
  const localeStr = locale === 'ru' ? 'ru-RU' : locale === 'de' ? 'de-DE' : 'en-GB'
  // Snippet leads with what searchers compare (piece, age, material, price), then the shop's own text
  const summary = seo('productDescription', { name, details: details ? ` — ${details}` : '', price: formatPrice(product.price_eur ?? 0, 'EUR', localeStr) })
  const description = `${summary} ${getLocalizedField(record, 'description', locale as Locale)}`.trim()

  return pageMetadata({
    locale,
    path: `/catalog/${product.slug}`,
    title: sold ? seo('soldTitle', { name }) : name,
    description,
    // Branded share card with photo and price (opengraph-image.tsx); PNG works in every messenger
    images: [{ url: localizedUrl(locale, `/catalog/${product.slug}/opengraph-image`), width: 1200, height: 630, alt: name }],
  })
}


export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  const [t, nav, catalog, found, seo] = await Promise.all([
    getTranslations({ locale, namespace: 'product' }),
    getTranslations({ locale, namespace: 'nav' }),
    getTranslations({ locale, namespace: 'catalog' }),
    getProduct(slug),
    getTranslations({ locale, namespace: 'seo' }),
  ])

  if (!found) notFound()
  const { product, sold } = found
  const productRecord = product as unknown as Record<string, string | null | undefined>
  const name = getLocalizedField(productRecord, 'name', locale as Locale)
  const description = getLocalizedField(productRecord, 'description', locale as Locale)
  const provenance = getLocalizedField(productRecord, 'provenance', locale as Locale)
  const material = catalog.has(`materials.${product.material}`) ? catalog(`materials.${product.material}`) : product.material

  const relatedPromise = createClient().then((supabase) => supabase
    .from('products')
    .select('id, slug, sku, name_ru, name_en, name_de, images, year_circa, material, price_eur')
    .eq('is_available', true)
    .eq('category_id', product.category_id)
    .neq('id', product.id)
    .limit(4))

  const localeStr = locale === 'ru' ? 'ru-RU' : locale === 'de' ? 'de-DE' : 'en-GB'

  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()])
  const cookieRegion = getCookieRegion(cookieStore as Parameters<typeof getCookieRegion>[0])
  const region: Region = cookieRegion ?? getRegionFromHeaders(headerStore)

  const targetCurrency = regionCurrencies.get(region) ?? 'EUR'
  const exchangeRatesPromise = targetCurrency === 'EUR' || product.price_override?.currency === targetCurrency
    ? Promise.resolve({} as Record<string, number>)
    : getExchangeRates()
  const [{ data: relatedRaw }, exchangeRates] = await Promise.all([relatedPromise, exchangeRatesPromise])
  const related = (relatedRaw ?? []) as ProductCardItem[]
  const priceInfo = await getPriceForRegion(
    product.price_eur ?? 0,
    product.price_override as { amount: number; currency: string } | null,
    region,
    exchangeRates
  )

  const categoryRecord = product.categories as unknown as Record<string, string | null | undefined> | null
  const categoryName = categoryRecord ? getLocalizedField(categoryRecord, 'name', locale as Locale) : ''
  const productLd = productJsonLd({
    locale,
    slug: product.slug,
    name,
    description: description || name,
    images: (product.images ?? []).filter((src) => /^https:\/\//.test(src)),
    sku: product.sku,
    priceEur: product.price_eur ?? 0,
    available: !sold,
    category: categoryName || null,
    material: material || null,
    countryOfOrigin: countryName(product.country_of_origin, 'en'),
    year: product.year_circa,
  })
  const breadcrumbLd = breadcrumbJsonLd(locale, [
    { name: seo('breadcrumbHome'), path: '/' },
    { name: nav('catalog'), path: '/catalog' },
    ...(product.categories ? [{ name: categoryName, path: '/catalog', query: `?category=${encodeURIComponent(product.categories.slug)}` }] : []),
    { name },
  ])

  const cardItem: ProductCardItem = {
    id: product.id,
    slug: product.slug,
    sku: product.sku,
    name_ru: product.name_ru,
    name_en: product.name_en,
    name_de: product.name_de,
    images: product.images ?? [],
    year_circa: product.year_circa,
    material: product.material,
    price_eur: product.price_eur,
  }

  const country = countryName(product.country_of_origin, locale)
  // The lot's particulars, in the order a printed catalogue gives them
  const specs = [
    { label: t('year'), value: product.year_circa ? formatYear(product.year_circa, locale, true) : null },
    { label: t('country'), value: country },
    { label: t('material'), value: product.material ? material : null },
    { label: t('size'), value: product.size },
    { label: catalog('filters.category'), value: categoryName || null },
  ].filter((spec): spec is { label: string; value: string } => Boolean(spec.value))

  const [leadParagraph, ...restParagraphs] = (description ?? '').split('\n').map((para) => para.trim()).filter(Boolean)

  return (
    <div className="min-h-screen bg-background pt-20 text-foreground">
      <JsonLd data={productLd} />
      <JsonLd data={breadcrumbLd} />
      <ViewTracker slug={slug} />
      {!sold && (
        <ProductViewEvent item={{ id: product.sku || product.id, name, price: product.price_eur ?? 0, category: categoryName || null }} />
      )}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14 lg:px-8">
        <nav aria-label={t('breadcrumbs')} className="mb-10 flex min-w-0 items-center gap-3 smallcaps text-muted-foreground">
          <TransitionLink href="/" className="link-lux shrink-0 transition-colors hover:text-foreground">{nav('home')}</TransitionLink>
          <span aria-hidden="true" className="h-px w-4 shrink-0 bg-gold/40" />
          <TransitionLink href="/catalog" className="link-lux shrink-0 transition-colors hover:text-foreground">{nav('catalog')}</TransitionLink>
          <span aria-hidden="true" className="h-px w-4 shrink-0 bg-gold/40" />
          {product.categories && (
            <>
              <TransitionLink href={`/catalog?category=${encodeURIComponent(product.categories.slug)}`} className="link-lux hidden shrink-0 transition-colors hover:text-foreground sm:inline">{categoryName}</TransitionLink>
              <span aria-hidden="true" className="hidden h-px w-4 shrink-0 bg-gold/40 sm:inline-block" />
            </>
          )}
          <span className="truncate text-gold">{name}</span>
        </nav>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          {/* No entrance animation here: the photo arrives through the shared-element page transition */}
          <div className="lg:sticky lg:top-28 lg:col-span-7 lg:self-start">
            <PhotoGallery images={product.images ?? []} alt={name} productId={product.id} />
          </div>

          {/* Catalogue entry */}
          <article className="flex flex-col lg:col-span-5">
            <header>
              <div className="flex items-center justify-between gap-4">
                <p className="cat-fade text-[1.0625rem] text-muted-foreground [animation-delay:150ms]">{t('lotNumber', { sku: product.sku })}</p>
                <FavoriteButton item={cardItem} className="h-11 w-11 shrink-0 border border-gold/25" />
              </div>
              <div className="mt-4 overflow-hidden">
                <h1 className="heading-display cat-rise pb-[0.3em] text-4xl leading-[1.02] text-foreground [animation-delay:120ms] md:text-5xl">{name}</h1>
              </div>
            </header>

            {/* Phones: price and button stay in reach in a bar at the bottom of the screen (globals.css makes room for it) */}
            <div
              data-buy-bar={sold ? undefined : ''}
              className={`cat-fade mt-6 [animation-delay:350ms] ${sold ? '' : 'max-lg:fixed max-lg:inset-x-0 max-lg:bottom-[var(--cookie-banner-h,0px)] max-lg:z-40 max-lg:mt-0 max-lg:flex max-lg:items-center max-lg:gap-4 max-lg:border-t max-lg:border-gold/30 max-lg:bg-background max-lg:px-4 max-lg:py-3 sm:max-lg:px-6'}`}
            >
              <div className={sold ? '' : 'max-lg:shrink-0'}>
                <p className={sold ? 'smallcaps text-muted-foreground' : 'sr-only'}>{sold ? t('soldLabel') : t('priceLabel')}</p>
                {/* Euros first, as in the catalogue, the cart and the order; the visitor's currency is a guide */}
                <p className="mt-1 overflow-hidden pb-[0.14em] max-lg:mt-0">
                  <span className={`heading-display cat-rise block [animation-delay:420ms] ${sold ? 'text-6xl text-muted-foreground line-through decoration-2' : 'text-3xl lg:text-7xl'}`}>
                    {formatPrice(product.price_eur ?? 0, 'EUR', localeStr)}
                  </span>
                </p>
                {priceInfo.currency !== 'EUR' && (
                  <p className="font-display text-[0.9375rem] text-muted-foreground lg:mt-1">
                    ≈ {formatPrice(priceInfo.amount, priceInfo.currency, localeStr)}
                  </p>
                )}
              </div>
              <div className={sold ? 'mt-6' : 'max-lg:min-w-0 max-lg:flex-1 lg:mt-6'}>
                {sold ? (
                  <>
                    <p className="border-y border-gold/25 py-4 font-display text-lg leading-relaxed text-muted-foreground">{t('soldNotice')}</p>
                    <TransitionLink
                      href={product.categories ? `/catalog?category=${encodeURIComponent(product.categories.slug)}` : '/catalog'}
                      className="btn-lux mt-3 w-full"
                    >
                      {t('soldBrowse')}
                    </TransitionLink>
                  </>
                ) : (
                  <AddToCartButton product={product} label={t('addToCart')} />
                )}
              </div>
            </div>

            <TransitionLink
              href={`/contacts?item=${encodeURIComponent(product.sku)}#contact-form`}
              className="btn-ghost cat-fade group mt-3 w-full [animation-delay:450ms]"
            >
              <MessageCircle size={14} aria-hidden="true" className="text-gold transition-transform duration-500 ease-lux group-hover:-rotate-12" />
              {t('askAboutItem')}
            </TransitionLink>

            {specs.length > 0 && (
              <section className="cat-fade mt-8 [animation-delay:550ms]">
                <h2 className="sr-only">{t('detailsTitle')}</h2>
                <dl className="flex flex-col">
                  {specs.map((spec) => (
                    <div key={spec.label} className="flex items-baseline gap-3 border-b border-foreground/10 py-3">
                      <dt className="shrink-0 smallcaps text-muted-foreground">{spec.label}</dt>
                      <span aria-hidden="true" className="flex-1" />
                      <dd className="text-right font-display text-[1.0625rem] text-foreground">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {leadParagraph && (
              <section className="mt-14">
                <h2 className="heading-display mb-4 text-3xl">{t('descriptionTitle')}</h2>
                <div className="space-y-4 text-[1.0625rem] leading-[1.75] text-muted-foreground">
                  <p>{leadParagraph}</p>
                  {restParagraphs.map((para, i) => <p key={i}>{para}</p>)}
                </div>
              </section>
            )}

            {provenance && (
              <section className="mt-12 border-l border-gold/40 pl-6">
                <h2 className="heading-display mb-3 text-3xl">{t('provenance')}</h2>
                <p className="font-display text-lg leading-relaxed text-foreground/90">{provenance}</p>
              </section>
            )}
          </article>
        </div>

        {related.length > 0 && (
          <section className="mt-28 border-t border-gold/15 pt-20">
            <div className="mb-12 flex items-end justify-between gap-6">
              <h2 className="heading-display text-4xl text-foreground md:text-5xl">{t('similarItems')}</h2>
              <TransitionLink href="/catalog" className="link-lux hidden smallcaps text-gold sm:inline">{nav('catalog')}</TransitionLink>
            </div>
            <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} locale={locale as Locale} />
              ))}
            </div>
          </section>
        )}

        <RecentlyViewed current={cardItem} locale={locale as Locale} />
      </div>
    </div>
  )
}
