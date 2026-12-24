import { cache } from 'react'
import { createClient } from '@/lib/supabaseServer'
import { PageHeader } from '@/components/ui/PageHeader'
import { ContentText, contentPlaceholder, localizedContent, type ContentItem } from '@/components/admin/MarkdownEditor'

export const getSiteContent = cache(async (pageKey: ContentItem['page_key']): Promise<ContentItem | null> => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('site_content')
    .select('id, page_key, title_ru, title_en, title_de, content_ru, content_en, content_de, metadata, updated_at')
    .eq('page_key', pageKey)
    .maybeSingle()
  if (error) console.error('[site content]', error)
  return error ? null : data as ContentItem | null
})

/** A page whose text hasn't been written in the admin yet shows a placeholder, which must stay out of the index */
export async function isPlaceholderPage(pageKey: ContentItem['page_key'], locale: string) {
  return !localizedContent(await getSiteContent(pageKey), locale, 'content')
}

export async function SiteContentPage({ pageKey, locale, defaultTitle }: {
  pageKey: ContentItem['page_key']
  locale: string
  defaultTitle: string
}) {
  const item = await getSiteContent(pageKey)
  return (
    <article className="min-h-screen bg-background text-foreground">
      <PageHeader title={localizedContent(item, locale, 'title') || defaultTitle} />
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6 md:pt-14 lg:px-8">
        <div className="prose-lux max-w-[65ch]"><ContentText content={localizedContent(item, locale, 'content') || contentPlaceholder(locale)} /></div>
      </div>
    </article>
  )
}
