'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { ArrowRight } from 'lucide-react'
import { TransitionLink } from '@/components/transitions/ViewTransitions'
import { getLocalizedField } from '@/lib/getLocalizedField'
import type { Category } from '@/types'
import type { Locale } from '@/types'
import { EASE, SectionHead } from './SectionHead'

interface CategoriesGridProps {
  categories: Category[]
  /** A representative photograph per category id, for categories without their own image */
  covers?: Record<string, string>
  locale: Locale
  title: string
}

const pad = (n: number) => String(n).padStart(2, '0')

/** The departments as a catalogue index: a typeset list, with the department's photograph beside it. */
export function CategoriesGrid({ categories, covers = {}, locale, title }: CategoriesGridProps) {
  const t = useTranslations('home')

  const rows = categories.map((cat) => {
    const record = cat as unknown as Record<string, string | null | undefined>
    return {
      id: cat.id,
      slug: cat.slug,
      name: getLocalizedField(record, 'name', locale),
      description: getLocalizedField(record, 'description', locale),
      image: cat.image_url || covers[cat.id] || null,
    }
  })
  const firstWithImage = Math.max(0, rows.findIndex((r) => r.image))
  const [active, setActive] = useState(firstWithImage)
  const [previous, setPrevious] = useState(-1)

  if (!rows.length) return null

  const show = (i: number) => {
    if (i === active || !rows.at(i)?.image) return
    setPrevious(active)
    setActive(i)
  }

  return (
    <section aria-labelledby="home-departments" className="relative py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHead index="II" eyebrow={t('footerCollection')} title={title} id="home-departments">
          <TransitionLink href="/catalog" className="group flex min-h-11 items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-foreground">
            <span className="link-lux">{t('footerFullCatalog')}</span>
            <ArrowRight size={13} aria-hidden="true" className="text-gold transition-transform duration-500 ease-lux group-hover:translate-x-1" />
          </TransitionLink>
        </SectionHead>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-x-10">
          {/* Plate: the photograph of the department under the pointer. The new plate is wiped up over the
              previous one, which stays put underneath until covered. Decorative: each row carries its own name. */}
          <div aria-hidden="true" className="hidden lg:col-span-5 lg:block">
            <div className="sticky top-28 aspect-[4/5] overflow-hidden bg-deep">
              {rows.map((row, i) =>
                row.image ? (
                  <div
                    key={row.id}
                    className={`absolute inset-0 ${
                      i === active
                        ? 'z-20 [clip-path:inset(0_0_0_0)] transition-[clip-path] duration-[900ms] ease-[cubic-bezier(.65,0,.35,1)] motion-reduce:transition-none'
                        : i === previous
                          ? 'z-10 [clip-path:inset(0_0_0_0)]'
                          : 'z-0 [clip-path:inset(100%_0_0_0)]'
                    }`}
                  >
                    <Image
                      src={row.image}
                      alt=""
                      fill
                      sizes="(max-width: 1024px) 1px, 40vw"
                      className={`object-cover transition-transform duration-[1400ms] ease-lux motion-reduce:transition-none ${
                        i === active ? 'scale-100' : 'scale-[1.08]'
                      }`}
                    />
                  </div>
                ) : null,
              )}
              <p className="absolute bottom-4 left-4 z-30 font-display text-sm italic text-[#F6F1E8] [text-shadow:0_1px_12px_rgb(0_0_0/0.6)]">
                {pad(active + 1)} — {rows.at(active)?.name}
              </p>
            </div>
          </div>

          {/* Index: rules draw in one after another, then the names appear in place */}
          <motion.ol
            initial="hidden"
            whileInView="shown"
            viewport={{ once: true, amount: 0.15 }}
            transition={{ staggerChildren: 0.055 }}
            className="border-b border-gold/20 lg:col-span-7"
          >
            {rows.map((row, i) => (
              <motion.li key={row.id} className="relative">
                <motion.span
                  aria-hidden="true"
                  variants={{ hidden: { scaleX: 0 }, shown: { scaleX: 1 } }}
                  transition={{ duration: 1, ease: EASE }}
                  className="absolute inset-x-0 top-0 h-px origin-left bg-gold/20"
                />
                <motion.div variants={{ hidden: { opacity: 0 }, shown: { opacity: 1 } }} transition={{ duration: 0.7, delay: 0.2 }}>
                  <TransitionLink
                    href={`/catalog?category=${encodeURIComponent(row.slug)}`}
                    onMouseEnter={() => show(i)}
                    onFocus={() => show(i)}
                    className="group grid grid-cols-[2.5rem_1fr_auto] items-center gap-x-4 py-5 sm:grid-cols-[3.5rem_1fr_auto] md:py-6"
                  >
                    <span
                      className={`font-display text-base italic transition-colors duration-500 ${
                        i === active ? 'text-gold' : 'text-muted-foreground'
                      } lg:group-hover:text-gold`}
                    >
                      {pad(i + 1)}
                    </span>
                    <span className="min-w-0">
                      <span className="heading-display block text-[1.75rem] leading-tight text-foreground transition-transform duration-700 ease-lux group-hover:translate-x-2 sm:text-4xl">
                        {row.name}
                      </span>
                      {row.description && (
                        <span className="mt-1 line-clamp-1 block max-w-lg text-[13px] text-muted-foreground transition-transform delay-[40ms] duration-700 ease-lux group-hover:translate-x-2">
                          {row.description}
                        </span>
                      )}
                    </span>
                    {row.image ? (
                      // Phones and tablets get the photograph in the row; desktop shows it on the plate
                      <span className="relative block h-16 w-12 overflow-hidden bg-deep lg:hidden">
                        <Image src={row.image} alt="" fill sizes="48px" className="object-cover" />
                      </span>
                    ) : (
                      <span className="lg:hidden" />
                    )}
                    <ArrowRight
                      size={16}
                      aria-hidden="true"
                      className="hidden -translate-x-2 text-gold opacity-0 transition-[transform,opacity] duration-500 ease-lux group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 lg:block"
                    />
                  </TransitionLink>
                </motion.div>
              </motion.li>
            ))}
          </motion.ol>
        </div>
      </div>
    </section>
  )
}
