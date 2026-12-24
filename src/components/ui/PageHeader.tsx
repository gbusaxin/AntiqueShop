import type { ComponentProps, ReactNode } from 'react'

type PageHeaderProps = Omit<ComponentProps<'header'>, 'title'> & {
  title: string
  /** Beside the title on wide screens, under it on phones */
  aside?: ReactNode
}

/** The head of a page: its title large on the sky band, over a shelf. */
export function PageHeader({ title, aside, children, ...props }: PageHeaderProps) {
  const size = title.length > 18 ? 'text-[clamp(2.4rem,6vw,5rem)]' : 'text-[clamp(2.6rem,13.3vw,3.25rem)] md:text-[clamp(3.25rem,9vw,7.5rem)]'
  return (
    <header {...props} className="band-sky pt-20">
      <div className="mx-auto max-w-7xl px-4 pb-3 pt-6 sm:px-6 md:pb-5 md:pt-10 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-x-14 gap-y-1">
          {/* Keyed, so that another title (a category) is painted again */}
          <h1 key={title} className={`heading-display paint max-w-full hyphens-auto break-words pb-[0.12em] leading-[1] text-gold dark:text-foreground ${size}`}>
            {title}
          </h1>
          {aside && <div className="max-w-sm md:pb-4">{aside}</div>}
        </div>
        {children}
      </div>
      <div className="shelf" />
    </header>
  )
}
