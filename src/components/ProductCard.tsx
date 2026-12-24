import type { CSSProperties } from 'react'
import { useTranslations } from 'next-intl'
import { TransitionLink } from '@/components/transitions/ViewTransitions'
import { FavoriteButton } from '@/components/favorites/FavoriteButton'
import { Piece } from '@/components/ui/Piece'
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
  /** Rendered width of the card for responsive images (defaults to .shelves: two in a row on phones, then four) */
  sizes?: string
  /** Position in an entrance stagger: the piece is set down once when the card mounts (catalogue grid, favourites) */
  enter?: number
  /** The large lot: a tinted panel from `sm` up, price and name at its top, the piece standing at its foot */
  feature?: boolean
  /** The page's first pieces: preloaded at high priority instead of lazy */
  priority?: boolean
}

const GRID_SIZES = '(max-width: 768px) 46vw, (max-width: 1280px) 23vw, 290px'

/** One lot standing on its stretch of shelf. In a grid without column gaps the stretches join into one long shelf. */
export function ProductCard({ product, locale, sizes = GRID_SIZES, enter, feature = false, priority = false }: ProductCardProps) {
  const tCatalog = useTranslations('catalog')
  const name = getLocalizedField(product as unknown as Record<string, string | null | undefined>, 'name', locale)
  const materialKey = `materials.${product.material}`
  const material = product.material && (tCatalog.has(materialKey) ? tCatalog(materialKey) : product.material)
  const year = product.year_circa && formatYear(product.year_circa, locale)

  return (
    <div className="group relative h-full" style={enter === undefined ? undefined : ({ '--i': Math.min(enter, 8) } as CSSProperties)}>
      <TransitionLink
        href={`/catalog/${product.slug}`}
        locale={locale}
        data-testid="product-card"
        className="flex h-full flex-col outline-offset-4"
      >
        {/* Travels into the product gallery during the page transition */}
        <div data-vt-photo={product.id} className={`stage ${feature ? 'aspect-square bg-deep sm:aspect-auto sm:flex-1' : 'aspect-square'} ${enter === undefined ? '' : 'set-down'}`}>
          <Piece photo={product.images?.[0]} sizes={sizes} priority={priority} />
        </div>
        <div className="shelf" />

        <div className={feature ? 'pt-3 sm:order-first sm:bg-deep sm:p-8' : 'pr-4 pt-3 sm:min-h-[9rem] sm:pr-6 sm:pt-4'}>
          <p className={`heading-display pr-10 ${feature ? 'text-4xl sm:text-6xl' : 'text-2xl sm:text-[1.75rem]'}`}>
            {formatPrice(product.price_eur, 'EUR', locale === 'ru' ? 'ru-RU' : locale === 'de' ? 'de-DE' : 'en-GB')}
          </p>
          <p className={`mt-1.5 line-clamp-3 leading-snug ${feature ? 'text-lg sm:mt-3 sm:text-xl' : ''}`}>
            <span className="link-lux">{name}</span>
          </p>
          {(material || year) && (
            <p className="mt-1 text-[0.9375rem] text-muted-foreground">
              {material}{material && year && ', '}<span className="whitespace-nowrap">{year}</span>
            </p>
          )}
        </div>
      </TransitionLink>
      {/* Beside the price. A sibling of the link (a button must not live inside an <a>), placed by a box of the stage's shape */}
      <div className={`pointer-events-none absolute inset-x-0 top-0 aspect-square ${feature ? 'sm:aspect-auto' : ''}`}>
        <FavoriteButton item={product} className={`pointer-events-auto !absolute right-0 top-full mt-3 ${feature ? 'sm:right-6 sm:mt-8' : 'sm:right-3'}`} />
      </div>
    </div>
  )
}
