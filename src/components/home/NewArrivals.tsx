import { TransitionLink } from '@/components/transitions/ViewTransitions'
import { ProductCard } from '@/components/ProductCard'
import type { Locale, Product } from '@/types'

interface NewArrivalsProps {
  products: Product[]
  locale: Locale
  title: string
  linkLabel: string
}

/** The latest piece large, the four before it beside it. */
export function NewArrivals({ products, locale, title, linkLabel }: NewArrivalsProps) {
  if (!products.length) return null

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-2 md:mb-12">
        <h2 className="heading-display text-5xl md:text-7xl">{title}</h2>
        <TransitionLink href="/catalog" className="smallcaps flex min-h-11 items-center">
          <span className="link-lux">{linkLabel}</span>
        </TransitionLink>
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-4 sm:gap-x-6">
        {products.slice(0, 5).map((product, i) => (
          <li key={product.id} className={i === 0 ? 'col-span-2 sm:row-span-2' : undefined}>
            <ProductCard
              product={product}
              locale={locale}
              feature={i === 0 ? 'sm' : undefined}
              sizes={i === 0 ? '(max-width: 640px) 92vw, (max-width: 1280px) 48vw, 600px' : '(max-width: 640px) 46vw, (max-width: 1280px) 23vw, 290px'}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
