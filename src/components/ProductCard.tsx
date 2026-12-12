import type { CSSProperties } from 'react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { TransitionLink } from '@/components/transitions/ViewTransitions'
import { FavoriteButton } from '@/components/favorites/FavoriteButton'
import { getLocalizedField } from '@/lib/getLocalizedField'
import { formatPrice } from '@/lib/getPriceForRegion'
import type { Product } from '@/types'
import type { Locale } from '@/types'

// sku and material are optional: older favourites / recently-viewed snapshots in localStorage were saved without them
export type ProductCardItem = Pick<Product, 'id' | 'slug' | 'name_ru' | 'name_en' | 'name_de' | 'images' | 'year_circa' | 'price_eur'> &
  Partial<Pick<Product, 'sku' | 'material'>>

interface ProductCardProps {
  product: ProductCardItem
  locale: Locale
  /** @deprecated Ignored: the lot number now comes from the piece's sku, as on the product page */
  lot?: number
  /** Rendered width of the card for responsive images (defaults to the catalog grid) */
  sizes?: string
  /** Position in an entrance stagger: the card unveils once when it mounts (catalogue grid, favourites) */
  enter?: number
  /** Lead lot: on wide screens the photo grows to fill a double-height grid cell */
  feature?: boolean
  /** The page's LCP photo (first catalogue lot): preloaded at high priority instead of lazy */
  priority?: boolean
}

// Phones: the photo is the screen minus page padding and the plate's mat, not 100vw
const GRID_SIZES = '(max-width: 640px) calc(100vw - 64px), (max-width: 1024px) 50vw, 25vw'

export function ProductCard({ product, locale, sizes = GRID_SIZES, enter, feature = false, priority = false }: ProductCardProps) {
  const tProduct = useTranslations('product')
  const tCatalog = useTranslations('catalog')
  const name = getLocalizedField(product as unknown as Record<string, string | null | undefined>, 'name', locale)
  const [cover, alternate] = product.images ?? []
  const materialKey = `materials.${product.material}`
  // Museum label: material and period on one italic line, as under a plate
  const particulars = [
    product.material ? (tCatalog.has(materialKey) ? tCatalog(materialKey) : product.material) : null,
    product.year_circa,
  ].filter(Boolean).join(', ')

  return (
    <div className="group relative h-full" style={enter === undefined ? undefined : ({ '--i': Math.min(enter, 8) } as CSSProperties)}>
      <TransitionLink
        href={`/catalog/${product.slug}`}
        locale={locale}
        data-testid="product-card"
        className="group relative flex h-full flex-col outline-offset-4"
      >
        <div className={`plate plate-lift ${feature ? 'xl:flex xl:min-h-0 xl:flex-1 xl:flex-col' : ''}`}>
          <div className={`plate-window aspect-[4/5] ${feature ? 'xl:aspect-auto xl:min-h-0 xl:flex-1' : ''} ${enter === undefined ? '' : 'cat-lot'}`}>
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

        <div className={`flex flex-col pt-5 ${feature ? '' : 'flex-1'} ${enter === undefined ? '' : 'cat-lot-label'}`}>
          <p className={`line-clamp-2 font-display leading-snug text-foreground ${feature ? 'text-[1.3rem] xl:text-[1.85rem] xl:leading-[1.15]' : 'text-[1.3rem]'}`}>
            <span className="link-lux">{name}</span>
          </p>
          {particulars && <p className="mt-1.5 font-display text-[0.9375rem] italic text-muted-foreground">{particulars}</p>}
          <div className="mt-auto flex items-baseline justify-between gap-3 pt-4">
            {product.sku ? <span className="label-caps">{tProduct('lotNumber', { sku: product.sku })}</span> : <span />}
            <p className="font-display text-[1.15rem] text-foreground">
              {formatPrice(product.price_eur, 'EUR', locale === 'ru' ? 'ru-RU' : locale === 'de' ? 'de-DE' : 'en-GB')}
            </p>
          </div>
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
