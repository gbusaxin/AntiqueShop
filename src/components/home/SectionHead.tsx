import type { ReactNode } from 'react'

export const EASE = [0.22, 1, 0.36, 1] as const

interface SectionHeadProps {
  /** Catalogue section number, e.g. "I" */
  index: string
  eyebrow?: string
  title: string
  id?: string
  children?: ReactNode
}

/** Shared section opening, set like a chapter head in a printed catalogue: a rule, the number, the title. */
export function SectionHead({ index, eyebrow, title, id, children }: SectionHeadProps) {
  return (
    <div className="mb-12 grid grid-cols-1 gap-6 border-t border-foreground/15 pt-5 md:mb-16 md:grid-cols-12 md:items-end md:gap-x-10">
      <div className="md:col-span-8">
        <p className="smallcaps flex items-baseline gap-3 text-muted-foreground">
          <span className="font-display text-lg italic normal-case text-gold [font-variant-caps:normal]">{index}.</span>
          {eyebrow}
        </p>
        <h2 id={id} className="heading-display mt-3 text-4xl text-foreground md:text-6xl">
          {title}
        </h2>
      </div>
      {children && <div className="md:col-span-4 md:justify-self-end">{children}</div>}
    </div>
  )
}
