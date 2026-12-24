import type { CSSProperties } from 'react'
import Image from 'next/image'
import { TransitionLink } from '@/components/transitions/ViewTransitions'

export interface WindowPiece {
  id: string
  slug: string
  name: string
  price: string
  /** The cut-out (lib/cutout.ts): its file and width / height */
  src: string
  ratio: number
}

interface HeroSectionProps {
  /** One word, set across the whole width (.hero-word in globals.css) */
  title: string
  titleRest: string
  subtitle: string
  ctaLabel: string
  pieces: WindowPiece[]
}

/** The shop window: what the shop sells in one word, and its finest pieces standing in front of it with their prices. */
export function HeroSection({ title, titleRest, subtitle, ctaLabel, pieces }: HeroSectionProps) {
  return (
    <section data-testid="hero-section" className="band-sky overflow-hidden pb-10 pt-[4.75rem] lg:pb-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="hero-copy relative">
          <h1 data-testid="hero-title" className="heading-display">
            <span className="hero-word paint block">{title}</span>{' '}
            <span className="block text-[1.85rem] sm:text-4xl lg:w-[29cqw] lg:pt-1 lg:text-[3.2cqw]">{titleRest}</span>
          </h1>

          {pieces.length > 0 && (
            <ul className="window mt-2 lg:absolute lg:inset-x-0 lg:bottom-0 lg:mt-0 lg:pl-[31cqw]">
              {pieces.map((piece, i) => (
                <li key={piece.id} className="set-down max-sm:[&:nth-child(4)]:hidden" style={{ '--r': piece.ratio, '--w': piece.ratio ** 0.38, '--i': i + 2 } as CSSProperties}>
                  <TransitionLink href={`/catalog/${piece.slug}`} className="group relative block outline-offset-4">
                    <span data-vt-photo={piece.id} className="piece">
                      <Image src={piece.src} alt="" fill sizes="(max-width: 640px) 36vw, (max-width: 1024px) 26vw, 240px" priority={i < 3} />
                    </span>
                    <span className="sr-only">{piece.name}, </span>
                    <span className="heading-display absolute inset-x-0 top-full pt-5 text-center text-xl sm:text-2xl">{piece.price}</span>
                  </TransitionLink>
                </li>
              ))}
            </ul>
          )}

          <div className="relative max-lg:pt-14 lg:w-[27cqw] lg:pb-9 lg:pt-4">
            <p className="max-w-md text-lg leading-snug text-muted-foreground">{subtitle}</p>
            <TransitionLink href="/catalog" className="btn-lux mt-4 !min-h-14 lg:mt-5 !text-lg max-sm:w-full">
              {ctaLabel}
            </TransitionLink>
          </div>
        </div>
      </div>
    </section>
  )
}
