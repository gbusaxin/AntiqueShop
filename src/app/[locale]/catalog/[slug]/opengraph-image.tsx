import { join } from 'node:path'
import sharp from 'sharp'
import { createClient } from '@supabase/supabase-js'
import { getTranslations } from 'next-intl/server'
import { cutout } from '@/lib/cutout'
import { formatYear } from '@/lib/formatYear'
import { getLocalizedField } from '@/lib/getLocalizedField'
import { formatPrice } from '@/lib/getPriceForRegion'
import { OG_SIZE, renderProductOgImage } from '@/lib/og/productOgImage'
import { getSiteUrl } from '@/lib/seo'
import type { Locale } from '@/types'

export const runtime = 'nodejs'
export const size = OG_SIZE
export const contentType = 'image/png'
export const alt = 'VintagEmpire'
// Cache the generated card; prices rarely change and the image is fetched by every link preview.
export const revalidate = 3600

const ALLOWED_IMAGE_HOST = /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//

async function download(photo: string | undefined) {
  if (!photo || !ALLOWED_IMAGE_HOST.test(photo)) return undefined
  const res = await fetch(photo, { signal: AbortSignal.timeout(5000) })
  return res.ok ? Buffer.from(await res.arrayBuffer()) : undefined
}

/** The piece as it stands in the shop, or else its photo. Satori cannot decode WebP (our upload format), hence PNG and JPEG. */
async function toImage(photo: string | undefined) {
  const piece = cutout(photo)
  try {
    const file = piece?.src.startsWith('/') ? join(process.cwd(), 'public', piece.src) : await download(photo)
    if (!file) return undefined
    const image = piece
      ? sharp(file).resize(500, 430, { fit: 'inside' }).png()
      : sharp(file).resize(330, 430, { fit: 'cover' }).jpeg({ quality: 86 })
    const { data, info } = await image.toBuffer({ resolveWithObject: true })
    return { src: `data:image/${info.format};base64,${data.toString('base64')}`, width: info.width, height: info.height }
  } catch {
    return undefined
  }
}

export default async function ProductOgImage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
  const [{ data }, catalog] = await Promise.all([
    supabase
      .from('products')
      .select('name_ru, name_en, name_de, images, price_eur, year_circa, material')
      .eq('slug', slug)
      .maybeSingle(),
    getTranslations({ locale, namespace: 'catalog' }),
  ])

  const localeStr = locale === 'ru' ? 'ru-RU' : locale === 'de' ? 'de-DE' : 'en-GB'
  const footnote = new URL(getSiteUrl()).host

  if (!data) {
    return renderProductOgImage({ name: 'VintagEmpire', price: '', footnote })
  }

  const name = getLocalizedField(data as unknown as Record<string, string | null | undefined>, 'name', locale as Locale)
  const material = data.material && catalog.has(`materials.${data.material}`) ? catalog(`materials.${data.material}`) : data.material
  const details = [data.year_circa ? formatYear(data.year_circa, locale, true) : null, material].filter(Boolean).join(' · ')

  return renderProductOgImage({
    name,
    details: details || undefined,
    price: formatPrice(data.price_eur, 'EUR', localeStr),
    image: await toImage(Array.isArray(data.images) ? data.images[0] : undefined),
    footnote,
  })
}
