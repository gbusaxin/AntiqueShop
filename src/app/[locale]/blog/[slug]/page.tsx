import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { ArrowLeft } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { ContentText } from '@/components/admin/MarkdownEditor'
import { JsonLd } from '@/components/JsonLd'
import { BlogGallery } from '@/components/blog/BlogGallery'
import { PageHeader } from '@/components/ui/PageHeader'
import { getBlogPost } from '@/components/blog/queries'
import { localizedBlog } from '@/components/blog/types'
import { blogDate, blogListHref, blogUrl } from '@/components/blog/metadata'

interface ArticlePageProps {
  params: Promise<{ locale: string; slug: string }>
}

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { locale, slug } = await params
  const post = await getBlogPost(slug)
  if (!post) notFound()
  const t = await getTranslations({ locale, namespace: 'blog' })
  const title = localizedBlog(post, locale, 'title')
  const description = localizedBlog(post, locale, 'excerpt')

  return pageMetadata({
    locale,
    path: `/blog/${encodeURIComponent(post.slug)}`,
    title,
    description,
    type: 'article',
    images: post.images[0] ? [{ url: post.images[0], alt: t('imageAlt', { title, number: 1 }) }] : undefined,
    openGraph: {
      publishedTime: post.published_at ?? post.created_at,
      modifiedTime: post.updated_at,
      tags: post.tags,
    },
  })
}


export default async function BlogArticlePage({ params }: ArticlePageProps) {
  const { locale, slug } = await params
  const post = await getBlogPost(slug)
  if (!post) notFound()
  const t = await getTranslations({ locale, namespace: 'blog' })
  const title = localizedBlog(post, locale, 'title')
  const excerpt = localizedBlog(post, locale, 'excerpt')
  const date = post.published_at ?? post.created_at
  const url = blogUrl(locale, `/blog/${encodeURIComponent(post.slug)}`)
  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description: excerpt,
    datePublished: date,
    dateModified: post.updated_at,
    inLanguage: locale,
    keywords: post.tags.join(', '),
    publisher: { '@type': 'Organization', name: 'VintagEmpire' },
    ...(post.images.length ? { image: post.images } : {}),
    ...(url ? { url, mainEntityOfPage: { '@type': 'WebPage', '@id': url } } : {}),
  }

  return (
    <article className="min-h-screen bg-background text-foreground">
      <JsonLd data={jsonLd} />
      <PageHeader title={title} aside={<time dateTime={date} className="block text-lg font-medium">{blogDate(date, locale)}</time>}>
        <Link href="/blog" locale={locale} className="link-lux mt-4 inline-flex items-center gap-2">
          <ArrowLeft size={16} aria-hidden="true" /> {t('backToBlog')}
        </Link>
      </PageHeader>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-3xl">
          {excerpt && <p className="break-words text-xl leading-relaxed sm:text-2xl">{excerpt}</p>}
          {post.tags.length > 0 && (
            <ul aria-label={t('tags')} className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-muted-foreground">
              {post.tags.map((tag, index) => (
                <li key={`${tag}-${index}`} className="max-w-full">
                  <Link href={blogListHref(1, tag)} locale={locale} className="break-words underline underline-offset-4 hover:text-gold">{tag}</Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <BlogGallery images={post.images} title={title} locale={locale} />
        <div className="mt-12 max-w-3xl sm:mt-16 [&>div]:text-base [&>div]:leading-8 [&_blockquote]:font-serif [&_blockquote]:text-xl [&_h1]:text-3xl [&_h2]:text-3xl [&_h3]:text-2xl [&_h4]:text-xl [&_h5]:text-lg [&_h6]:text-base [&_pre]:text-sm">
          <ContentText content={localizedBlog(post, locale, 'content')} />
        </div>
        <footer className="mt-16 max-w-3xl border-t border-gold/20 pt-8">
          <Link href="/blog" locale={locale} className="inline-flex items-center gap-2 text-sm underline underline-offset-4 hover:text-gold">
            <ArrowLeft size={16} aria-hidden="true" /> {t('allArticles')}
          </Link>
        </footer>
      </div>
    </article>
  )
}
