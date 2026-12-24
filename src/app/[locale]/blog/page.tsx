import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { BlogCard } from '@/components/blog/BlogCard'
import { PageHeader } from '@/components/ui/PageHeader'
import { blogListHref } from '@/components/blog/metadata'
import { getBlogListing, parseBlogFilters, type BlogSearchParams } from '@/components/blog/queries'

interface BlogPageProps {
  params: Promise<{ locale: string }>
  searchParams: Promise<BlogSearchParams>
}

export async function generateMetadata({ params, searchParams }: BlogPageProps): Promise<Metadata> {
  const { locale } = await params
  const { page: requestedPage, tag } = parseBlogFilters(await searchParams)
  const { page } = await getBlogListing(requestedPage, tag)
  const [t, seo] = await Promise.all([
    getTranslations({ locale, namespace: 'blog' }),
    getTranslations({ locale, namespace: 'seo' }),
  ])
  const href = blogListHref(page, tag)
  const query = href.slice('/blog'.length)
  const base = tag ? `${t('title')}: ${tag}` : t('title')
  return pageMetadata({
    locale,
    path: '/blog',
    query,
    title: page > 1 ? `${base}, ${seo('pageSuffix', { page })}` : base,
    description: t('description'),
  })
}


export default async function BlogPage({ params, searchParams }: BlogPageProps) {
  const { locale } = await params
  const { page: requestedPage, tag } = parseBlogFilters(await searchParams)
  const { posts, count, page, totalPages } = await getBlogListing(requestedPage, tag)
  const t = await getTranslations({ locale, namespace: 'blog' })

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PageHeader title={t('title')} aside={<p className="text-lg leading-snug text-muted-foreground">{t('description')}</p>} />
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-4 sm:px-6 md:pb-28 lg:px-8">
        {/* Nothing to filter until the first article is out */}
        {(count > 0 || tag) && <div className="mb-10 flex flex-col gap-6 border-b border-gold/20 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[var(--fg-muted)]">{t('postCount', { count })}</p>
          <form action={`/${locale}/blog`} method="get" className="flex flex-wrap items-center gap-3">
            <label htmlFor="blog-tag" className="text-sm">{t('filterTag')}</label>
            <input id="blog-tag" name="tag" type="text" defaultValue={tag} maxLength={100} placeholder={t('tagPlaceholder')} className="field-lux min-w-0 flex-1 !text-sm placeholder:text-[var(--fg-muted)] sm:w-44 sm:flex-none" />
            <button type="submit" className="btn-ghost !px-5 !py-2">{t('applyFilter')}</button>
            {tag && <Link href="/blog" locale={locale} className="text-sm underline underline-offset-4 hover:text-gold">{t('clearFilter')}</Link>}
          </form>
        </div>}

        {tag && <p className="mb-8 break-words text-sm text-[var(--fg-muted)]">{t('filteredBy', { tag })}</p>}
        {posts.length ? (
          <section aria-label={t('articles')} className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-10">
            {posts.map((post) => <BlogCard key={post.id} post={post} locale={locale} />)}
          </section>
        ) : (
          <section className="py-12 md:py-20">
            <h2 className="heading-display text-3xl sm:text-5xl">{t(tag ? 'emptyFilteredTitle' : 'emptyTitle')}</h2>
            <p className="mt-4 max-w-md leading-relaxed text-muted-foreground">{t(tag ? 'emptyFilteredDescription' : 'emptyDescription')}</p>
            {tag && <Link href="/blog" locale={locale} className="mt-6 inline-block underline underline-offset-4 hover:text-gold">{t('allArticles')}</Link>}
          </section>
        )}

        {totalPages > 1 && (
          <nav aria-label={t('pagination')} className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-gold/20 pt-8 text-sm">
            {page > 1 ? <Link href={blogListHref(page - 1, tag)} locale={locale} rel="prev" className="px-2 py-2 underline underline-offset-4 hover:text-gold">{t('previous')}</Link> : <span aria-disabled="true" className="px-2 py-2 text-[var(--fg-muted)]">{t('previous')}</span>}
            <span aria-current="page" className="text-[var(--fg-muted)]">{t('pageOf', { page, total: totalPages })}</span>
            {page < totalPages ? <Link href={blogListHref(page + 1, tag)} locale={locale} rel="next" className="px-2 py-2 underline underline-offset-4 hover:text-gold">{t('next')}</Link> : <span aria-disabled="true" className="px-2 py-2 text-[var(--fg-muted)]">{t('next')}</span>}
          </nav>
        )}
      </div>
    </div>
  )
}
