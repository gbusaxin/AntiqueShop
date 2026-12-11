'use client'

import { useCallback, useEffect, useState } from 'react'
import useEmblaCarousel from 'embla-carousel-react'
import { useTranslations } from 'next-intl'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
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

export function FeaturedCarousel({ products, locale, title }: FeaturedCarouselProps) {
  const t = useTranslations('home')
  const tCatalog = useTranslations('catalog')
  const reduceMotion = useReducedMotion()
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    align: 'start',
    // A flick carries across several pieces and settles slowly, like a drawer on good runners
    skipSnaps: true,
    duration: 34,
    slidesToScroll: 1,
    breakpoints: {
      '(min-width: 768px)': { slidesToScroll: 2 },
      '(min-width: 1024px)': { slidesToScroll: 1 },
    },
  })
  const [paused, setPaused] = useState(false)
  // Explicit pause control for the auto-advancing slides (WCAG 2.2.2)
  const [stopped, setStopped] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([])

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi])
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi])
  const scrollTo = useCallback((i: number) => emblaApi?.scrollTo(i), [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    const onSelect = () => {
      setScrollSnaps(emblaApi.scrollSnapList())
      setSelectedIndex(emblaApi.selectedScrollSnap())
    }
    onSelect()
    emblaApi.on('select', onSelect)
    emblaApi.on('reInit', onSelect)
    return () => {
      emblaApi.off('select', onSelect)
      emblaApi.off('reInit', onSelect)
    }
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi || paused || stopped || reduceMotion || scrollSnaps.length < 2) return
    const id = setInterval(() => emblaApi.scrollNext(), 4500)
    return () => clearInterval(id)
  }, [emblaApi, paused, stopped, reduceMotion, scrollSnaps.length])

  if (!products.length) return null
  // When every item fits on screen there is nothing to scroll: hide arrows, pager and autoplay
  const scrollable = scrollSnaps.length > 1

  const navButton =
    'group flex h-11 w-11 items-center justify-center border border-gold/30 text-foreground transition-[color,border-color] duration-500 ease-lux hover:border-gold hover:text-gold-rich active:scale-[0.96]'

  return (
    <section className="pb-16 pt-24 md:pb-20 md:pt-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHead index="I" eyebrow={tCatalog('eyebrow')} title={title}>
          <div className="flex items-center gap-6">
            <TransitionLink href="/catalog" className="group hidden min-h-11 items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-foreground sm:flex">
              <span className="link-lux">{t('footerFullCatalog')}</span>
              <ArrowRight size={13} aria-hidden="true" className="text-gold transition-transform duration-500 ease-lux group-hover:translate-x-1" />
            </TransitionLink>
            <div className={`flex items-center gap-2 ${scrollable ? '' : 'hidden'}`}>
              {/* Hidden by CSS, not by useReducedMotion: the server can't know the preference, and a missing button breaks hydration */}
              <button type="button" onClick={() => setStopped((v) => !v)} className={`${navButton} motion-reduce:hidden`} aria-label={stopped ? t('playAnimation') : t('pauseAnimation')}>
                {stopped ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
              </button>
              <button type="button" onClick={scrollPrev} className={navButton} aria-label={t('carouselPrevious')}>
                <ChevronLeft size={16} aria-hidden="true" className="transition-transform duration-500 ease-lux group-hover:-translate-x-0.5" />
              </button>
              <button type="button" onClick={scrollNext} className={navButton} aria-label={t('carouselNext')}>
                <ChevronRight size={16} aria-hidden="true" className="transition-transform duration-500 ease-lux group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </SectionHead>

        {/* The row opens like a vitrine curtain drawn left to right; the wrapper is observed, the clipped child animates */}
        <motion.div initial="hidden" whileInView="shown" viewport={{ once: true, amount: 0.25 }}>
          <motion.div
            variants={{ hidden: { clipPath: 'inset(0% 100% 0% 0%)' }, shown: { clipPath: 'inset(0% 0% 0% 0%)' } }}
            // clip-path isn't a transform, so MotionConfig won't skip it: snap it open under reduced motion
            transition={{ duration: reduceMotion ? 0 : 1.2, ease: [0.65, 0, 0.35, 1] }}
          >
            <div
              className="cursor-grab overflow-hidden active:cursor-grabbing"
              ref={emblaRef}
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              onFocusCapture={() => setPaused(true)}
              onBlurCapture={() => setPaused(false)}
            >
              <div className="flex gap-5 md:gap-7">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className="min-w-[260px] flex-[0_0_260px] md:min-w-[300px] md:flex-[0_0_300px] lg:min-w-[280px] lg:flex-[0_0_calc(25%-21px)]"
                  >
                    <ProductCard product={product} locale={locale} sizes="(max-width: 768px) 260px, (max-width: 1024px) 300px, 25vw" />
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>

        <div className={`mt-12 items-center justify-center gap-4 ${scrollable ? 'flex' : 'hidden'}`}>
          <span className="heading-display w-8 text-right text-lg tabular-nums text-gold">
            {String(selectedIndex + 1).padStart(2, '0')}
          </span>
          <div className="flex items-center">
            {scrollSnaps.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => scrollTo(i)}
                aria-current={i === selectedIndex ? 'true' : undefined}
                // 44px tall, 24px+ wide: comfortable to tap even though the line itself is a hairline
                className="group flex h-11 w-7 items-center justify-center"
                aria-label={t('carouselSlide', { number: i + 1 })}
              >
                <span
                  className={`block h-px w-6 origin-center transition-[transform,background-color] duration-700 ease-lux ${
                    i === selectedIndex ? 'scale-x-100 bg-gold' : 'scale-x-[0.45] bg-gold/30 group-hover:bg-gold/60'
                  }`}
                />
              </button>
            ))}
          </div>
          <span className="heading-display w-8 text-lg tabular-nums text-muted-foreground">
            {String(scrollSnaps.length || 1).padStart(2, '0')}
          </span>
        </div>
      </div>
    </section>
  )
}
