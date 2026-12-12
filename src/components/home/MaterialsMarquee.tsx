import { useTranslations } from 'next-intl'
import { TransitionLink } from '@/components/transitions/ViewTransitions'

const MATERIALS = ['Porcelain', 'Crystal', 'Pewter', 'Faience', 'Silver', 'Glass', 'Ceramic', 'Wood'] as const

/** The materials as a still running head between two rules; each name opens the filtered catalogue. */
export function MaterialsMarquee() {
  const t = useTranslations('catalog')

  return (
    <nav data-testid="materials-marquee" aria-label={t('filters.material')} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <ul className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1 border-y border-foreground/15 py-6 md:gap-x-5 md:py-8">
        {MATERIALS.map((material, i) => (
          <li key={material} className="flex items-baseline gap-x-3 md:gap-x-5">
            {i > 0 && <span aria-hidden="true" className="text-xl text-muted-foreground">·</span>}
            <TransitionLink
              href={`/catalog?material=${material}`}
              className="link-lux whitespace-nowrap font-display text-2xl italic text-foreground/80 transition-colors duration-500 hover:text-foreground md:text-[2rem]"
            >
              {t(`materials.${material}`)}
            </TransitionLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
