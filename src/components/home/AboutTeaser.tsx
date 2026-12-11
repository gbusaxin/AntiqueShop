'use client'

import { motion } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { ArrowRight } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { EASE, SectionHead } from './SectionHead'

const FOUNDED = 1987
// Derived, so the figure never goes stale
const YEARS = new Date().getFullYear() - FOUNDED

// Later digits follow sooner: one wave, not a metronome
const DIGIT_DELAYS = [0, 0.09, 0.16, 0.21]

export function AboutTeaser() {
  const t = useTranslations('home')

  return (
    <section data-testid="heritage-section" className="relative bg-deep/60 py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHead index="III" eyebrow={t('heritageEyebrow')} title={t('heritageTitle')} />

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-x-10">
          {/* The founding year, set as type: each figure rises out of its own mask */}
          <motion.div
            initial="hidden"
            whileInView="shown"
            viewport={{ once: true, amount: 0.5 }}
            className="lg:col-span-5"
          >
            <p className="heading-display flex text-[clamp(6rem,15vw,13rem)] italic leading-[0.85] text-foreground"
            >
              <span className="sr-only">{FOUNDED}</span>
              {String(FOUNDED)
                .split('')
                .map((digit, i) => (
                  <span key={i} aria-hidden="true" className="inline-block overflow-hidden pb-[0.06em]">
                    <motion.span
                      className="inline-block"
                      variants={{ hidden: { y: '105%' }, shown: { y: '0%' } }}
                      transition={{ duration: 1.1, delay: DIGIT_DELAYS.at(i), ease: EASE }}
                    >
                      {digit}
                    </motion.span>
                  </span>
                ))}
            </p>
            <motion.div
              variants={{ hidden: { opacity: 0 }, shown: { opacity: 1 } }}
              transition={{ duration: 0.8, delay: 0.5 }}
              className="mt-6 flex items-baseline gap-4 border-t border-gold/20 pt-4 text-[11px] uppercase tracking-[0.24em] text-muted-foreground"
            >
              <span className="text-gold">{t('city')}</span>
              <span>
                {YEARS} {t('heritageYears')}
              </span>
            </motion.div>
          </motion.div>

          <div className="flex flex-col gap-7 lg:col-span-6 lg:col-start-7 lg:pt-4">
            <p className="text-[15px] leading-[1.85] text-muted-foreground first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-display first-letter:text-[4.2rem] first-letter:leading-[0.8] first-letter:text-foreground">
              {t('heritageFirst')}
            </p>
            <p className="text-[15px] leading-[1.85] text-muted-foreground">{t('heritageSecond')}</p>
            <div className="pt-2">
              <Link href="/about" className="btn-ghost group">
                {t('heritageLink')}
                <ArrowRight size={14} aria-hidden="true" className="text-gold transition-transform duration-500 ease-lux group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
