'use client'

import { useRef } from 'react'
import Image from 'next/image'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { TransitionLink } from '@/components/transitions/ViewTransitions'

export interface HeroItem {
  src: string
  name: string
  slug: string
  sku: string
  /** Catalogue line under the photo, e.g. "Porcelain · c. 1960s" */
  detail?: string
}

interface HeroSectionProps {
  title: string
  subtitle: string
  ctaLabel: string
  secondaryLabel: string
  years: number
  yearsLabel: string
  item?: HeroItem
}

/** Line-art amphora used when the catalogue has no photographs yet. */
function AmphoraArt() {
  return (
    <svg viewBox="0 0 200 260" fill="none" aria-hidden="true" className="h-2/3 w-2/3 text-muted-foreground">
      <path
        d="M78 20h44M84 20c0 14-6 18-6 30 0 10 10 14 10 22 0 12-34 26-34 74 0 40 22 70 48 82 26-12 48-42 48-82 0-48-34-62-34-74 0-8 10-12 10-22 0-12-6-16-6-30"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path d="M58 92c-22-4-30 14-20 26M142 92c22-4 30 14 20 26" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}

// Word delays shrink as the line goes on, so the headline lands as one wave rather than a metronome
const wordDelay = (i: number) => Math.round(140 + 85 * i - 3 * i * i)

export function HeroSection({ title, subtitle, ctaLabel, secondaryLabel, years, yearsLabel, item }: HeroSectionProps) {
  const t = useTranslations('home')
  const tProduct = useTranslations('product')
  const sectionRef = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] })
  // The photo drifts slower than the page: a slight depth, never the text
  const photoY = useTransform(scrollYProgress, [0, 1], ['0%', '10%'])
  // MotionConfig's reducedMotion doesn't cover scroll-linked style values
  const still = useReducedMotion()

  const words = title.trim().split(/\s+/)
  const settled = wordDelay(words.length)

  return (
    <section
      ref={sectionRef}
      data-testid="hero-section"
      className="relative flex min-h-[100svh] flex-col overflow-hidden pb-10 pt-24 lg:pb-12 lg:pt-28"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 sm:px-6 lg:px-8">
        {/* Masthead line, as on the cover of a sale catalogue */}
        <div className="hm-fade smallcaps flex items-baseline justify-between gap-6 border-b border-foreground/15 pb-4 text-muted-foreground">
          <span>
            VintagEmpire · {t('city')}
          </span>
          <span>{t('established', { year: 1987 })}</span>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-12 pt-10 lg:grid-cols-12 lg:gap-x-10 lg:pt-12">
          {/* Copy */}
          <div className="flex flex-col lg:col-span-7 lg:pb-2">
            <h1
              data-testid="hero-title"
              className="heading-display hyphens-auto text-[clamp(2.6rem,4.9vw,5.4rem)] leading-[1.02] text-foreground"
            >
              {words.map((word, i) => {
                const isLast = i === words.length - 1
                return (
                  <span key={`${word}-${i}`}>
                    <span className="inline-block overflow-hidden pb-[0.2em] align-bottom">
                      <span
                        className={`hm-mask-up inline-block ${isLast ? 'italic' : ''}`}
                        style={{ animationDelay: `${wordDelay(i)}ms` }}
                      >
                        {word}
                      </span>
                    </span>
                    {!isLast && ' '}
                  </span>
                )
              })}
            </h1>

            <div className="pt-10 lg:pt-12">
              <p
                className="hm-rise max-w-md text-[1.0625rem] leading-[1.65] text-muted-foreground"
                style={{ animationDelay: `${settled}ms` }}
              >
                {subtitle}
              </p>

              <div
                className="hm-rise mt-9 flex flex-wrap items-center gap-x-10 gap-y-6"
                style={{ animationDelay: `${settled + 90}ms` }}
              >
                <TransitionLink href="/catalog" className="btn-lux group">
                  {ctaLabel}
                  <ArrowRight size={14} aria-hidden="true" className="transition-transform duration-500 ease-lux group-hover:translate-x-1" />
                </TransitionLink>
                <TransitionLink
                  href="/about"
                  className="smallcaps inline-flex min-h-11 items-center text-[1.0625rem] text-foreground"
                >
                  <span className="link-lux">{secondaryLabel}</span>
                </TransitionLink>
              </div>
            </div>

            <p
              className="hm-fade mt-auto hidden items-baseline gap-4 pt-10 smallcaps text-muted-foreground lg:flex"
              style={{ animationDelay: `${settled + 250}ms` }}
            >
              <span className="heading-display text-3xl normal-case tracking-normal text-foreground">{years}</span>
              {yearsLabel}
            </p>
          </div>

          {/* Exhibit: the photograph is the hero, tipped into its plate */}
          <figure className="max-w-lg lg:col-span-5 lg:max-w-none">
            <div className="plate">
              {/* The window is clipped, never the image's opacity: the LCP photo paints with the first frame */}
              <div className="plate-window hm-unveil aspect-[4/5] lg:aspect-auto lg:h-[min(calc(100svh-23rem),34rem)]">
                {item ? (
                  <motion.div style={{ y: still ? 0 : photoY }} className="absolute -inset-y-[6%] inset-x-0">
                    <div className="hm-settle relative h-full w-full">
                      <Image
                        src={item.src}
                        alt={item.name}
                        fill
                        priority
                        // LCP: `priority` alone preloads at Low, behind the font preloads and the scripts
                        fetchPriority="high"
                        sizes="(max-width: 1024px) 86vw, 440px"
                        className="object-cover"
                      />
                    </div>
                  </motion.div>
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <AmphoraArt />
                  </div>
                )}
              </div>
            </div>

            {item && (
              // Museum label: the piece, its particulars, its lot
              <figcaption className="relative mt-5 pt-4">
                <span
                  aria-hidden="true"
                  className="hm-rule absolute inset-x-0 top-0 h-px bg-foreground/20"
                  style={{ animationDelay: '700ms' }}
                />
                <TransitionLink
                  href={`/catalog/${item.slug}`}
                  className="hm-fade group grid grid-cols-[1fr_auto] items-baseline gap-x-4"
                  style={{ animationDelay: '900ms' }}
                >
                  <span className="min-w-0">
                    <span className="line-clamp-1 font-display text-[1.0625rem] text-foreground">
                      <span className="link-lux">{item.name}</span>
                    </span>
                    {item.detail && (
                      <span className="mt-0.5 block font-display text-[0.9375rem] italic text-muted-foreground">
                        {item.detail}
                      </span>
                    )}
                  </span>
                  <span className="label-caps flex items-center gap-2 self-end">
                    {tProduct('lotNumber', { sku: item.sku })}
                    <ArrowRight
                      size={13}
                      aria-hidden="true"
                      className="text-gold transition-transform duration-500 ease-lux group-hover:translate-x-1"
                    />
                  </span>
                </TransitionLink>
              </figcaption>
            )}
          </figure>
        </div>
      </div>
    </section>
  )
}
