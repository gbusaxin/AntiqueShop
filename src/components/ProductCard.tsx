import type { CSSProperties } from 'react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { TransitionLink } from '@/components/transitions/ViewTransitions'
import { FavoriteButton } from '@/components/favorites/FavoriteButton'
import { VitrineFrame } from '@/components/ui/VitrineFrame'
import { getLocalizedField } from '@/lib/getLocalizedField'
import { formatPrice } from '@/lib/getPriceForRegion'
import type { Product } from '@/types'
import type { Locale } from '@/types'

// sku is optional: older favourites / recently-viewed snapshots in localStorage were saved without it
export type ProductCardItem = Pick<Product, 'id' | 'slug' | 'name_ru' | 'name_en' | 'name_de' | 'images' | 'year_circa' | 'price_eur'> &
  Partial<Pick<Product, 'sku'>>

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
}

const GRID_SIZES = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw'

export function ProductCard({ product, locale, sizes = GRID_SIZES, enter, feature = false }: ProductCardProps) {
  const tProduct = useTranslations('product')
  const name = getLocalizedField(product as unknown as Record<string, string | null | undefined>, 'name', locale)
  const [cover, alternate] = product.images ?? []

  return (
    <div className="group relative h-full" style={enter === undefined ? undefined : ({ '--i': Math.min(enter, 8) } as CSSProperties)}>
      <TransitionLink
        href={`/catalog/${product.slug}`}
        locale={locale}
        data-testid="product-card"
        className="group relative flex h-full flex-col outline-offset-4"
      >
        <VitrineFrame
          className={`frame-gilt relative aspect-[4/5] overflow-hidden bg-deep ${feature ? 'xl:aspect-auto xl:min-h-0 xl:flex-1' : ''} ${enter === undefined ? '' : 'cat-lot'}`}
        >
          {/* Travels into the product gallery during the page transition */}
          <div data-vt-photo={product.id} className="absolute inset-0 overflow-hidden">
            {cover ? (
              <>
                <Image
                  src={cover}
                  alt={name}
                  fill
                  sizes={sizes}
                  className={`object-cover transition-[transform,opacity] duration-[900ms] ease-lux [@media(hover:hover)]:group-hover:scale-[1.04] ${alternate ? 'group-hover:opacity-0' : ''}`}
                />
                {alternate && (
                  <Image
                    src={alternate}
                    alt=""
                    fill
                    sizes={sizes}
                    // Hover-only second photo: hidden (and so never downloaded) on touch screens
                    className="hidden scale-[1.04] object-cover [@media(hover:hover)]:block opacity-0 transition-[transform,opacity] duration-[900ms] ease-lux group-hover:scale-100 group-hover:opacity-100"
                  />
                )}
              </>
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(ellipse_at_top,rgb(var(--gold-rgb)/0.14),transparent_70%)]">
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className="text-muted-foreground" aria-hidden="true">
                  <rect x="8" y="8" width="32" height="32" rx="2" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="24" cy="22" r="6" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M8 36l8-8 6 6 8-10 10 12" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                </svg>
              </div>
            )}
          </div>
        </VitrineFrame>

        <div className={`flex flex-col pt-5 ${feature ? '' : 'flex-1'} ${enter === undefined ? '' : 'cat-lot-label'}`}>
          {(product.sku || product.year_circa) && (
            <div className="flex items-baseline justify-between gap-3 border-b border-gold/15 pb-2">
              {product.sku && (
                <span className="font-display text-[15px] italic text-gold">{tProduct('lotNumber', { sku: product.sku })}</span>
              )}
              {product.year_circa && (
                <span className="ml-auto text-[11px] uppercase tracking-[0.24em] text-muted-foreground">{product.year_circa}</span>
              )}
            </div>
          )}
          <p className={`mt-3 line-clamp-2 font-display font-medium leading-snug text-foreground transition-colors duration-500 group-hover:text-gold-rich ${feature ? 'text-[1.35rem] xl:text-[2rem] xl:leading-[1.15]' : 'text-[1.35rem]'}`}>
            {name}
          </p>
          <div className="mt-auto flex items-center gap-3 pt-4">
            <span className="h-px flex-1 bg-gold/20 transition-colors duration-500 group-hover:bg-gold/50" />
            <p className="font-serif text-base tabular-nums tracking-wide text-foreground">
              {formatPrice(product.price_eur, 'EUR', locale === 'ru' ? 'ru-RU' : locale === 'de' ? 'de-DE' : 'en-GB')}
            </p>
          </div>
        </div>
      </TransitionLink>
      {/* Sibling of the link (a button must not live inside an <a>) */}
      {/* Wrapper positions it: the button itself stays `relative` for its heart-burst animation */}
      {/* On mouse screens the heart waits for hover or focus; a saved piece always shows it */}
      <div className="absolute right-3 top-3 z-20 transition-opacity duration-500 ease-lux [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-within:opacity-100 [@media(hover:hover)]:has-[[data-active]]:opacity-100">
        <FavoriteButton item={product} />
      </div>
    </div>
  )
}
