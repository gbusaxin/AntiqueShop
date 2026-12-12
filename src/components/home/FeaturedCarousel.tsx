import { useTranslations } from 'next-intl'
import { ArrowRight } from 'lucide-react'
import { TransitionLink } from '@/components/transitions/ViewTransitions'
import { ProductCard } from '@/components/ProductCard'
import type { Product } from '@/types'
import type { Locale } from '@/types'
import { SectionHead } from './SectionHead'

interface FeaturedCarouselProps {
  products: Product[]
  locale: Locale
  title: string
}

/** Four recent acquisitions, hung in a row. Phones swipe the row natively; nothing advances on its own. */
export function FeaturedCarousel({ products, locale, title }: FeaturedCarouselProps) {
  const t = useTranslations('home')
  const tCatalog = useTranslations('catalog')

  if (!products.length) return null

  return (
    <section className="pb-16 pt-24 md:pb-24 md:pt-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHead index="I" eyebrow={tCatalog('eyebrow')} title={title}>
          <TransitionLink href="/catalog" className="group smallcaps flex min-h-11 items-center gap-2 text-[1.0625rem] text-foreground">
            <span className="link-lux">{t('footerFullCatalog')}</span>
            <ArrowRight size={13} aria-hidden="true" className="text-gold transition-transform duration-500 ease-lux group-hover:translate-x-1" />
          </TransitionLink>
        </SectionHead>

        {/* Bleeds to the screen edge while it scrolls on phones, sits on the grid from lg.
            Card `sizes` are the photo inside its mat (76% / 42% slide less the 6% mat; ~246px in the 4-up row) */}
        <ul className="-mx-4 grid snap-x snap-mandatory auto-cols-[76%] grid-flow-col gap-6 overflow-x-auto scroll-px-4 px-4 pb-4 pt-1 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:auto-cols-[42%] sm:px-6 lg:mx-0 lg:grid-flow-row lg:grid-cols-4 lg:gap-8 lg:overflow-visible lg:px-0">
          {products.slice(0, 4).map((product) => (
            <li key={product.id} className="snap-start">
              <ProductCard product={product} locale={locale} sizes="(max-width: 640px) 64vw, (max-width: 1024px) 36vw, 250px" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
