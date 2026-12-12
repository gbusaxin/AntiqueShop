import { getTranslations } from 'next-intl/server'
import { createClient } from '@/lib/supabaseServer'
import { HeroSection, type HeroItem } from '@/components/home/HeroSection'
import { MaterialsMarquee } from '@/components/home/MaterialsMarquee'
import { FeaturedCarousel } from '@/components/home/FeaturedCarousel'
import { CategoriesGrid } from '@/components/home/CategoriesGrid'
import { AboutTeaser } from '@/components/home/AboutTeaser'
import { JsonLd } from '@/components/JsonLd'
import { getLocalizedField } from '@/lib/getLocalizedField'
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
  const tCatalog = await getTranslations({ locale, namespace: 'catalog' })

  const supabase = await createClient()

  const [{ data: rawProducts }, { data: rawCategories }, { data: rawCovers }] = await Promise.all([
    supabase
      .from('products')
      .select('*')
      .eq('is_available', true)
      .order('created_at', { ascending: false })
      .limit(8),
    supabase.from('categories').select('*').eq('is_active', true).order('sort_order'),
    // A recent photograph per department, for the categories index
    supabase
      .from('products')
      .select('category_id, images')
      .eq('is_available', true)
      .not('category_id', 'is', null)
      .order('created_at', { ascending: false })
      .limit(200),
  ])

  const products = (rawProducts ?? []) as Product[]
  const categories = (rawCategories ?? []) as Category[]

  const [seo, contacts] = await Promise.all([
    getTranslations({ locale, namespace: 'seo' }),
    getSiteContent('contacts'),
  ])
  const organization = organizationJsonLd(seo('homeDescription'), contacts?.metadata ?? {})
  const website = websiteJsonLd(locale)

  const heroProduct = products.find((product) => Boolean(product.images?.[0]))
  const materialKey = `materials.${heroProduct?.material}`
  const heroItem: HeroItem | undefined = heroProduct && {
    src: heroProduct.images[0],
    slug: heroProduct.slug,
    sku: heroProduct.sku,
    name: getLocalizedField(heroProduct as unknown as Record<string, string | null | undefined>, 'name', locale as Locale),
    detail: [tCatalog.has(materialKey) ? tCatalog(materialKey) : null, heroProduct.year_circa].filter(Boolean).join(' · '),
  }

  // One recent photograph per department; the hero's photo is skipped so no picture shows twice
  const covers: Record<string, string> = {}
  for (const row of (rawCovers ?? []) as Pick<Product, 'category_id' | 'images'>[]) {
    const cover = row.images?.[0]
    if (!row.category_id || !cover || cover === heroItem?.src || covers[row.category_id]) continue
    covers[row.category_id] = cover
  }

  return (
    <div className="bg-background text-foreground">
      <JsonLd data={organization} />
      <JsonLd data={website} />
      <HeroSection
        title={t('title')}
        subtitle={t('subtitle')}
        ctaLabel={t('ctaButton')}
        secondaryLabel={tHome('heritageLink')}
        years={new Date().getFullYear() - 1987}
        yearsLabel={tHome('heritageYears')}
        item={heroItem}
      />

      <MaterialsMarquee />

      <FeaturedCarousel
        products={products.filter((product) => product !== heroProduct)}
        locale={locale as Locale}
        title={tHome('featured')}
      />

      <CategoriesGrid
        categories={categories}
        covers={covers}
        locale={locale as Locale}
        title={tCat('title')}
      />

      <AboutTeaser />
    </div>
  )
}
