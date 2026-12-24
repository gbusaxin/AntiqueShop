import { TransitionLink } from '@/components/transitions/ViewTransitions'
import { ProductCard, type ProductCardItem } from '@/components/ProductCard'
import type { Locale } from '@/types'

interface NewArrivalsProps {
  /** Five pieces; the first is shown large */
  products: ProductCardItem[]
  locale: Locale
  title: string
  linkLabel: string
}

/** The latest pieces: one large, four beside it on two shelves. */
export function NewArrivals({ products, locale, title, linkLabel }: NewArrivalsProps) {
  if (!products.length) return null

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
      <h2 className="heading-display mb-8 text-[2.75rem] md:mb-12 md:text-7xl">{title}</h2>
      <div className="relative">
        <ul className="grid grid-cols-2 gap-y-10 sm:grid-cols-[2fr_1fr_1fr] sm:gap-y-6">
          {products.map((product, i) => (
            // The large one stands level with the lower shelf: 9rem is the height of the labels under it (ProductCard)
            <li key={product.id} className={`set-down-view ${i === 0 ? 'col-span-2 sm:col-span-1 sm:row-span-2 sm:mb-36 sm:mr-8' : ''}`}>
              <ProductCard product={product} locale={locale} feature={i === 0} sizes={i === 0 ? '(max-width: 640px) 92vw, 45vw' : undefined} />
            </li>
          ))}
        </ul>
        <TransitionLink href="/catalog" className="btn-lux mt-8 max-sm:w-full sm:absolute sm:bottom-16 sm:left-0">
          {linkLabel}
        </TransitionLink>
      </div>
    </section>
  )
}
