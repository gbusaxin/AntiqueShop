import type { CSSProperties } from 'react'
import Image from 'next/image'
import { TransitionLink } from '@/components/transitions/ViewTransitions'

export interface CategoryPrice {
  slug: string
  name: string
  /** "53 pieces from €18" */
  stock: string
  /** What stands for the department: cut-outs (lib/cutout.ts) or plain photos */
  pieces: { src: string; ratio: number }[]
}

// Two shelves on wide screens: the three departments with the most stock on the upper one, the rest on the lower
const cell = (i: number) => (i === 0 ? 'basis-full lg:basis-2/5' : i < 3 ? 'basis-1/2 lg:basis-[30%]' : 'basis-1/2 lg:basis-[18%]')

/** What the shop sells and from how much: a cabinet with a piece from every department. Expects the rows sorted by stock. */
export function CategoryPrices({ rows, title }: { rows: CategoryPrice[]; title: string }) {
  if (!rows.length) return null

  return (
    <section aria-labelledby="home-departments" className="band-rose">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
        <h2 id="home-departments" className="heading-display mb-8 text-[2.75rem] md:mb-12 md:text-7xl">{title}</h2>
        <ul className="flex flex-wrap gap-y-9 lg:gap-y-14">
          {rows.map((row, i) => (
            <li key={row.slug} className={`set-down-view grow ${cell(i)}`}>
              <TransitionLink href={`/catalog?category=${encodeURIComponent(row.slug)}`} className="group block text-center outline-offset-4">
                <span className="flex h-44 items-end justify-center lg:h-60">
                  {row.pieces.map((piece) => (
                    <span key={piece.src} className="stage h-full max-w-72 flex-1">
                      <span className="piece" style={{ '--r': piece.ratio } as CSSProperties}>
                        <Image src={piece.src} alt="" fill sizes="(max-width: 1024px) 40vw, 260px" className="object-cover" />
                      </span>
                    </span>
                  ))}
                </span>
                <span className="shelf block" />
                <span className="heading-display block px-2 pt-4 text-2xl lg:text-[2rem]">
                  <span className="link-lux">{row.name}</span>
                </span>
                <span className="mt-1 block text-muted-foreground">{row.stock}</span>
              </TransitionLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
