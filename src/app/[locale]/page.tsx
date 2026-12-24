import { getTranslations } from 'next-intl/server'
import { createClient } from '@/lib/supabaseServer'
import { HeroSection } from '@/components/home/HeroSection'
import { NewArrivals } from '@/components/home/NewArrivals'
import { CategoryPrices } from '@/components/home/CategoryPrices'
import { JsonLd } from '@/components/JsonLd'
import { getLocalizedField } from '@/lib/getLocalizedField'
import { formatPrice } from '@/lib/getPriceForRegion'
import type { Product, Category, Locale } from '@/types'
import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { organizationJsonLd, websiteJsonLd } from '@/lib/structuredData'
import { getSiteContent } from '@/components/SiteContentPage'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const seo = await getTranslations({ locale, namespace: 'seo' })
  return pageMetadata({
    locale,
    path: '/',
    title: seo('homeTitle'),
    description: seo('homeDescription'),
    absoluteTitle: true,
  })
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'hero' })
  const tCat = await getTranslations({ locale, namespace: 'categories' })
  const tHome = await getTranslations({ locale, namespace: 'home' })
  const supabase = await createClient()

  const localeStr = locale === 'ru' ? 'ru-RU' : locale === 'de' ? 'de-DE' : 'en-GB'
  const available = () => supabase.from('products').select('*').eq('is_available', true)

  const [{ data: rawProducts }, { data: rawHero }, { data: rawCategories }, { data: rawStock }] = await Promise.all([
    available().order('created_at', { ascending: false }).limit(6),
    // The headline says porcelain, so the photo is the finest porcelain piece in stock
    available().eq('material', 'Porcelain').order('price_eur', { ascending: false }).limit(1),
    supabase.from('categories').select('*').eq('is_active', true).order('sort_order'),
    // shortcut: counts and lowest prices come from up to 1000 rows (Supabase's cap); move them into a view past that
    supabase.from('products').select('category_id, price_eur').eq('is_available', true),
  ])

  const products = (rawProducts ?? []) as Product[]
  const heroProduct = ((rawHero ?? []) as Product[]).concat(products).find((product) => Boolean(product.images?.[0]))
  const stock = (rawStock ?? []) as Pick<Product, 'category_id' | 'price_eur'>[]
  const priceFrom = (rows: typeof stock) => formatPrice(Math.min(...rows.map((row) => row.price_eur)), 'EUR', localeStr)
  const departments = ((rawCategories ?? []) as Category[])
    .map((category) => ({ category, rows: stock.filter((row) => row.category_id === category.id) }))
    .filter(({ rows }) => rows.length > 0)
    .sort((a, b) => b.rows.length - a.rows.length)

  const [seo, contacts] = await Promise.all([
    getTranslations({ locale, namespace: 'seo' }),
    getSiteContent('contacts'),
  ])
  const organization = organizationJsonLd(seo('homeDescription'), contacts?.metadata ?? {})
  const website = websiteJsonLd(locale)

  return (
    <div className="bg-background text-foreground">
      <JsonLd data={organization} />
      <JsonLd data={website} />
      <HeroSection
        title={t('title')}
        titleRest={t('titleRest')}
        subtitle={stock.length ? t('subtitle', { count: stock.length, price: priceFrom(stock) }) : ''}
        ctaLabel={t('ctaButton')}
        item={heroProduct && {
          src: heroProduct.images[0],
          slug: heroProduct.slug,
          name: getLocalizedField(heroProduct as unknown as Record<string, string | null | undefined>, 'name', locale as Locale),
          price: formatPrice(heroProduct.price_eur, 'EUR', localeStr),
        }}
      />

      <NewArrivals
        products={products.filter((product) => product.id !== heroProduct?.id)}
        locale={locale as Locale}
        title={tHome('featured')}
        linkLabel={tHome('footerFullCatalog')}
      />

      <CategoryPrices
        title={tCat('title')}
        rows={departments.map(({ category, rows }) => ({
          slug: category.slug,
          name: getLocalizedField(category as unknown as Record<string, string | null | undefined>, 'name', locale as Locale),
          pieces: tHome('pieces', { count: rows.length }),
          from: tHome('priceFrom', { price: priceFrom(rows) }),
        }))}
      />
    </div>
  )
}
