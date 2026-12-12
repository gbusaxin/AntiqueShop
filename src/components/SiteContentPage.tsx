import { cache } from 'react'
import { createClient } from '@/lib/supabaseServer'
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
    <div className="min-h-screen bg-background pt-20 text-foreground">
      <article className="mx-auto max-w-3xl px-4 pb-24 pt-16 sm:px-6 md:pt-24 lg:px-8">
        <header className="mb-12 border-b border-gold/20 pb-10">
          <h1 className="heading-display text-5xl md:text-7xl">{localizedContent(item, locale, 'title') || defaultTitle}</h1>
        </header>
        <div className="prose-lux max-w-[65ch]"><ContentText content={localizedContent(item, locale, 'content') || contentPlaceholder(locale)} /></div>
      </article>
    </div>
  )
}
