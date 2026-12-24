import { getTranslations } from 'next-intl/server'
import { createClient } from '@/lib/supabaseServer'
import { HeroSection } from '@/components/home/HeroSection'
import { NewArrivals } from '@/components/home/NewArrivals'
import { CategoryPrices } from '@/components/home/CategoryPrices'
import { JsonLd } from '@/components/JsonLd'
import type { ProductCardItem } from '@/components/ProductCard'
import { cutout } from '@/lib/cutout'
import { getLocalizedField } from '@/lib/getLocalizedField'
import { formatPrice } from '@/lib/getPriceForRegion'
import type { Category, Locale } from '@/types'
import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { organizationJsonLd, websiteJsonLd } from '@/lib/structuredData'
import { getSiteContent } from '@/components/SiteContentPage'

type StockItem = ProductCardItem & { category_id: string | null }

// The shop window, dressed by hand (stock numbers): these pieces come first while they are for sale.
// A sold one drops out and the most expensive of its kind takes its place.
const WINDOW = [
  '7444250', '1077841', '9094232', '3762272', // the hero
  '8061578', '3426236', '8308247', // porcelain in the cabinet
  '5002531', '7718916', '2454647', '5564057', '2337232', '2189761', '1707748', // one of every other department
]
const place = (item: StockItem) => (WINDOW.indexOf(item.sku ?? '') + 1 || WINDOW.length + 1)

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
  const named = (record: object) => getLocalizedField(record as Record<string, string | null | undefined>, 'name', locale as Locale)

  const [{ data: rawStock }, { data: rawCategories }] = await Promise.all([
    // shortcut: the page counts and picks from up to 1000 rows (Supabase's cap); move that into a view past it
    supabase
      .from('products')
      .select('id, slug, sku, name_ru, name_en, name_de, images, year_circa, material, price_eur, category_id')
      .eq('is_available', true)
      .order('created_at', { ascending: false }),
    supabase.from('categories').select('*').eq('is_active', true).order('sort_order'),
  ])

  const stock = (rawStock ?? []) as StockItem[]
  const dressed = [...stock].sort((a, b) => place(a) - place(b) || b.price_eur - a.price_eur)
  // The headline says porcelain, so porcelain stands in front of it
  const hero = dressed
    .filter((item) => item.material === 'Porcelain')
    .flatMap((item) => {
      const piece = cutout(item.images?.[0])
      return piece ? [{ id: item.id, slug: item.slug, name: named(item), price: formatPrice(item.price_eur, 'EUR', localeStr), ...piece }] : []
    })
    .slice(0, 4)
  const rest = (items: StockItem[]) => items.filter((item) => !hero.some((piece) => piece.id === item.id))
  const priceFrom = (rows: StockItem[]) => formatPrice(Math.min(...rows.map((row) => row.price_eur)), 'EUR', localeStr)
  const departments = ((rawCategories ?? []) as Category[])
    .map((category) => ({ category, rows: dressed.filter((row) => row.category_id === category.id) }))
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
        pieces={hero}
      />

      <NewArrivals
        // The five latest, the dearest of them large
        products={rest(stock).slice(0, 5).sort((a, b) => b.price_eur - a.price_eur)}
        locale={locale as Locale}
        title={tHome('featured')}
        linkLabel={tHome('footerFullCatalog')}
      />

      <CategoryPrices
        title={tCat('title')}
        rows={departments.map(({ category, rows }, i) => ({
          slug: category.slug,
          name: named(category),
          stock: `${tHome('pieces', { count: rows.length })} ${tHome('priceFrom', { count: rows.length, price: priceFrom(rows) })}`,
          pieces: rest(rows)
            .flatMap(({ images }) => cutout(images?.[0]) ?? (images?.[0] ? { src: images[0], ratio: 3 / 4 } : []))
            .slice(0, i === 0 ? 3 : 1),
        }))}
      />
    </div>
  )
}
