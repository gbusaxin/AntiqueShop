'use client'

import type { ReactNode } from 'react'
import { motion } from 'framer-motion'

export const EASE = [0.22, 1, 0.36, 1] as const

interface SectionHeadProps {
  /** Catalogue section number, e.g. "I" */
  index: string
  eyebrow?: string
  title: string
  id?: string
  children?: ReactNode
}

/**
 * Shared section opening: a hairline that draws across, then the title rising out of a mask.
 * The wrapper is what gets observed; the masked title alone would never count as "in view".
 */
export function SectionHead({ index, eyebrow, title, id, children }: SectionHeadProps) {
  return (
    <motion.div
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, amount: 0.6 }}
      className="relative mb-12 grid grid-cols-1 gap-6 pt-5 md:mb-16 md:grid-cols-12 md:items-end md:gap-x-10"
    >
      <motion.span
        aria-hidden="true"
        variants={{ hidden: { scaleX: 0 }, shown: { scaleX: 1 } }}
        transition={{ duration: 1.1, ease: EASE }}
        className="absolute inset-x-0 top-0 h-px origin-left bg-gold/25"
      />
      <div className="md:col-span-8">
        <motion.p
          variants={{ hidden: { opacity: 0 }, shown: { opacity: 1 } }}
          transition={{ duration: 0.8, delay: 0.15 }}
          className="flex items-baseline gap-4 text-[11px] uppercase tracking-[0.3em] text-muted-foreground"
        >
          <span className="font-display text-base italic normal-case tracking-normal text-gold">{index}.</span>
          {eyebrow}
        </motion.p>
        <h2 id={id} className="heading-display mt-4 overflow-hidden pb-[0.1em] text-4xl text-foreground md:text-6xl">
          <motion.span
            className="block"
            variants={{ hidden: { y: '105%' }, shown: { y: '0%' } }}
            transition={{ duration: 1, delay: 0.1, ease: EASE }}
          >
            {title}
          </motion.span>
        </h2>
      </div>
      {children && (
        <motion.div
          variants={{ hidden: { opacity: 0 }, shown: { opacity: 1 } }}
          transition={{ duration: 0.8, delay: 0.35 }}
          className="md:col-span-4 md:justify-self-end"
        >
          {children}
        </motion.div>
      )}
    </motion.div>
  )
}
