import type { CSSProperties } from 'react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { TransitionLink } from '@/components/transitions/ViewTransitions'
import { FavoriteButton } from '@/components/favorites/FavoriteButton'
import { getLocalizedField } from '@/lib/getLocalizedField'
import { formatYear } from '@/lib/formatYear'
import { formatPrice } from '@/lib/getPriceForRegion'
import type { Product } from '@/types'
import type { Locale } from '@/types'

// sku and material are optional: older favourites / recently-viewed snapshots in localStorage were saved without them
export type ProductCardItem = Pick<Product, 'id' | 'slug' | 'name_ru' | 'name_en' | 'name_de' | 'images' | 'year_circa' | 'price_eur'> &
  Partial<Pick<Product, 'sku' | 'material'>>

interface ProductCardProps {
  product: ProductCardItem
  locale: Locale
  /** Rendered width of the card for responsive images (defaults to the catalog grid) */
  sizes?: string
  /** Position in an entrance stagger: the card unveils once when it mounts (catalogue grid, favourites) */
  enter?: number
  /** Lead lot: from this breakpoint up the photo grows to fill a double-height grid cell */
  feature?: 'sm' | 'xl'
  /** The page's LCP photo (first catalogue lot): preloaded at high priority instead of lazy */
  priority?: boolean
}

// Phones: the photo is the screen minus page padding, not 100vw
const GRID_SIZES = '(max-width: 640px) calc(100vw - 32px), (max-width: 1024px) 50vw, 25vw'

// Spelled out per breakpoint: Tailwind only finds whole class names
const FILL_SM = { plate: 'sm:flex sm:min-h-0 sm:flex-1 sm:flex-col', window: 'sm:aspect-auto sm:min-h-0 sm:flex-1' }
const FILL_XL = { plate: 'xl:flex xl:min-h-0 xl:flex-1 xl:flex-col', window: 'xl:aspect-auto xl:min-h-0 xl:flex-1' }

export function ProductCard({ product, locale, sizes = GRID_SIZES, enter, feature, priority = false }: ProductCardProps) {
  const tCatalog = useTranslations('catalog')
  const name = getLocalizedField(product as unknown as Record<string, string | null | undefined>, 'name', locale)
  const [cover, alternate] = product.images ?? []
  const fill = feature && (feature === 'sm' ? FILL_SM : FILL_XL)
  const materialKey = `materials.${product.material}`
  const particulars = [
    product.material ? (tCatalog.has(materialKey) ? tCatalog(materialKey) : product.material) : null,
    product.year_circa && formatYear(product.year_circa, locale),
  ].filter(Boolean).join(', ')

  return (
    <div className="group relative h-full" style={enter === undefined ? undefined : ({ '--i': Math.min(enter, 8) } as CSSProperties)}>
      <TransitionLink
        href={`/catalog/${product.slug}`}
        locale={locale}
        data-testid="product-card"
        className="group relative flex h-full flex-col outline-offset-4"
      >
        <div className={`plate plate-lift ${fill?.plate ?? ''}`}>
          <div className={`plate-window aspect-[4/5] ${fill?.window ?? ''} ${enter === undefined ? '' : 'cat-lot'}`}>
            {/* Travels into the product gallery during the page transition */}
            <div data-vt-photo={product.id} className="absolute inset-0 overflow-hidden">
              {cover ? (
                <>
                  <Image
                    src={cover}
                    // The name is the link's text just below; repeating it here made screen readers say it twice
                    alt=""
                    fill
                    sizes={sizes}
                    priority={priority}
                    fetchPriority={priority ? 'high' : undefined}
                    className={`object-cover transition-opacity duration-[900ms] ease-lux ${alternate ? 'group-hover:opacity-0' : ''}`}
                  />
                  {alternate && (
                    <Image
                      src={alternate}
                      alt=""
                      fill
                      sizes={sizes}
                      // Hover-only second photo: hidden (and so never downloaded) on touch screens
                      className="hidden object-cover opacity-0 transition-opacity duration-[900ms] ease-lux [@media(hover:hover)]:block group-hover:opacity-100"
                    />
                  )}
                </>
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className="text-muted-foreground" aria-hidden="true">
                    <rect x="8" y="8" width="32" height="32" rx="2" stroke="currentColor" strokeWidth="1.5" />
                    <circle cx="24" cy="22" r="6" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M8 36l8-8 6 6 8-10 10 12" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                  </svg>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className={`pt-3 sm:pt-4 ${enter === undefined ? '' : 'cat-lot-label'}`}>
          <p className={`heading-display ${feature === 'sm' ? 'text-4xl sm:text-5xl' : feature ? 'text-2xl xl:text-5xl' : 'text-2xl'}`}>
            {formatPrice(product.price_eur, 'EUR', locale === 'ru' ? 'ru-RU' : locale === 'de' ? 'de-DE' : 'en-GB')}
          </p>
          <p className={`mt-1.5 line-clamp-3 leading-snug sm:line-clamp-2 ${feature === 'sm' ? 'text-lg sm:text-xl' : feature ? 'text-[1.0625rem] xl:text-xl' : 'text-[1.0625rem]'}`}>
            <span className="link-lux">{name}</span>
          </p>
          {particulars && <p className="mt-1 text-[0.9375rem] text-muted-foreground">{particulars}</p>}
        </div>
      </TransitionLink>
      {/* Sibling of the link (a button must not live inside an <a>) */}
      {/* Wrapper positions it: the button itself stays `relative` for its heart-burst animation */}
      {/* On mouse screens the heart waits for hover or focus; a saved piece always shows it */}
      <div className="absolute right-3 top-3 z-20 transition-[opacity,transform] duration-500 ease-lux [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-within:opacity-100 [@media(hover:hover)]:has-[[data-active]]:opacity-100">
        <FavoriteButton item={product} />
      </div>
    </div>
  )
}
