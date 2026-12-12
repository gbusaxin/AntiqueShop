import type { MetadataRoute } from 'next'
import { createAdminClient } from '@/lib/supabaseServer'
import { routing } from '@/i18n/routing'
import { localizedUrl } from '@/lib/seo'
import { localizedContent } from '@/components/admin/MarkdownEditor'

// Built per request from the database, so a new or sold piece shows up immediately
export const dynamic = 'force-dynamic'

type Entry = MetadataRoute.Sitemap[number]

/** One entry per locale, each listing every language version (hreflang in the sitemap) */
function localizedEntries(
  path: string,
  options: Omit<Entry, 'url' | 'alternates'> & { query?: string } = {}
): Entry[] {
  const { query = '', ...rest } = options
  const languages = Object.fromEntries([
    ...routing.locales.map((locale) => [locale, localizedUrl(locale, path, query)]),
    ['x-default', localizedUrl(routing.defaultLocale, path, query)],
  ])
  return routing.locales.map((locale) => ({
    url: localizedUrl(locale, path, query),
    alternates: { languages },
    ...rest,
  }))
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createAdminClient()

  const [{ data: candidates }, { data: sales }, { data: categories }, { data: posts }, { data: content }] = await Promise.all([
    // Sold pieces stay listed: their pages keep ranking for the piece and point buyers to similar lots.
    // shortcut: pieces sold before sold_order_id existed are left out; backfill that column to include them
    supabase
      .from('products')
      .select('slug, updated_at, images, category_id, is_available, sold_order_id')
      .or('is_available.is.true,sold_order_id.not.is.null')
      .order('updated_at', { ascending: false }),
    // The product page shows a piece as sold only while its order counts as a sale (else 404), so the sitemap does too
    supabase.from('orders').select('id').in('status', ['paid', 'shipped', 'completed']),
    supabase.from('categories').select('id, slug, updated_at').eq('is_active', true).order('sort_order'),
    supabase
      .from('blog_posts')
      .select('slug, updated_at')
      .eq('is_published', true)
      .lte('published_at', new Date().toISOString()),
    supabase.from('site_content').select('page_key, content_ru, content_en, content_de'),
  ])

  const sold = new Set((sales ?? []).map((order) => order.id))
  const products = (candidates ?? []).filter((product) => product.is_available || sold.has(product.sold_order_id))
  const listed = products.filter((product) => product.is_available)
  // An empty category page is thin content; it joins the sitemap once a piece is listed in it
  const stocked = new Set(listed.map((product) => product.category_id))
  // Pages still showing the "not published yet" placeholder are noindex, so they stay out too
  const written = new Set((content ?? []).filter((page) => localizedContent(page, 'en', 'content')).map((page) => page.page_key))

  const latestProduct = listed[0]?.updated_at ? new Date(listed[0].updated_at) : new Date()

  const pages: Entry[] = [
    ...localizedEntries('/', { lastModified: latestProduct, changeFrequency: 'daily', priority: 1 }),
    ...localizedEntries('/catalog', { lastModified: latestProduct, changeFrequency: 'daily', priority: 0.9 }),
    ...(categories ?? []).filter((category) => stocked.has(category.id)).flatMap((category) =>
      localizedEntries('/catalog', {
        query: `?category=${encodeURIComponent(category.slug)}`,
        lastModified: latestProduct,
        changeFrequency: 'daily',
        priority: 0.8,
      })
    ),
    ...products.flatMap((product) =>
      localizedEntries(`/catalog/${product.slug}`, {
        lastModified: product.updated_at ? new Date(product.updated_at) : undefined,
        changeFrequency: product.is_available ? 'weekly' : 'yearly',
        priority: product.is_available ? 0.7 : 0.3,
        // Image sitemap: product photos are what people search for in Google Images
        images: (Array.isArray(product.images) ? (product.images as string[]) : [])
          .filter((src) => /^https:\/\//.test(src))
          .slice(0, 5),
      })
    ),
    ...(posts?.length ? localizedEntries('/blog', { changeFrequency: 'weekly', priority: 0.5 }) : []),
    ...(posts ?? []).flatMap((post) =>
      localizedEntries(`/blog/${post.slug}`, {
        lastModified: post.updated_at ? new Date(post.updated_at) : undefined,
        changeFrequency: 'monthly',
        priority: 0.5,
      })
    ),
    ...(written.has('about') ? localizedEntries('/about', { changeFrequency: 'monthly', priority: 0.4 }) : []),
    ...localizedEntries('/contacts', { changeFrequency: 'monthly', priority: 0.4 }),
    ...(written.has('legal_offer') ? localizedEntries('/legal/offer', { changeFrequency: 'yearly', priority: 0.2 }) : []),
    ...(written.has('legal_privacy') ? localizedEntries('/legal/privacy', { changeFrequency: 'yearly', priority: 0.2 }) : []),
  ]

  return pages
}
