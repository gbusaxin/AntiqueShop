'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Pause, Play } from 'lucide-react'
import { TransitionLink } from '@/components/transitions/ViewTransitions'

const MATERIALS = ['Porcelain', 'Crystal', 'Pewter', 'Faience', 'Silver', 'Glass', 'Ceramic', 'Wood'] as const

/** A small hairline lozenge between names, as in a printed running head */
function Ornament() {
  return <span aria-hidden="true" className="block h-1.5 w-1.5 shrink-0 rotate-45 border border-gold/60" />
}

/** Endless ribbon of materials; each one is a shortcut into the filtered catalogue. */
export function MaterialsMarquee() {
  const t = useTranslations('catalog')
  const tHome = useTranslations('home')
  // Explicit pause for the endlessly scrolling ribbon (WCAG 2.2.2); hover/focus pausing alone isn't enough
  const [paused, setPaused] = useState(false)

  const renderRow = (hidden: boolean) => (
    <ul
      aria-hidden={hidden || undefined}
      className="flex shrink-0 items-center gap-10 pr-10 md:gap-14 md:pr-14"
    >
      {MATERIALS.map((material) => (
        <li key={material} className="flex items-center gap-10 md:gap-14">
          <TransitionLink
            href={`/catalog?material=${material}`}
            tabIndex={hidden ? -1 : undefined}
            className="heading-display whitespace-nowrap text-3xl italic text-foreground/75 transition-colors duration-500 hover:text-gold md:text-5xl"
          >
            {t(`materials.${material}`)}
          </TransitionLink>
          <Ornament />
        </li>
      ))}
    </ul>
  )

  return (
    <section data-testid="materials-marquee" aria-label={t('filters.material')} className="mask-fade-x group relative overflow-hidden border-y border-gold/15 py-7 md:py-9">
      <div className={`flex w-max animate-marquee group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] ${paused ? '[animation-play-state:paused]' : ''}`}>
        {renderRow(false)}
        {renderRow(true)}
      </div>
      <button
        type="button"
        onClick={() => setPaused((v) => !v)}
        aria-label={paused ? tHome('playAnimation') : tHome('pauseAnimation')}
        className="absolute bottom-0 right-0 flex h-11 w-11 items-center justify-center border border-gold/25 bg-[var(--bg)] text-muted-foreground transition-colors hover:border-gold hover:text-gold motion-reduce:hidden"
      >
        {paused ? <Play size={12} aria-hidden="true" /> : <Pause size={12} aria-hidden="true" />}
      </button>
    </section>
  )
}
