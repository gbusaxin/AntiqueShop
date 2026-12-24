import { TransitionLink } from '@/components/transitions/ViewTransitions'

export interface CategoryPrice {
  slug: string
  name: string
  /** "53 pieces" */
  pieces: string
  /** "from €18" */
  from: string
}

// Set by stock: the department with the most pieces is the largest thing in the section
const STEPS = [
  { cell: 'col-span-2 lg:col-span-6 lg:row-span-2', name: 'text-4xl lg:text-6xl', price: 'text-[clamp(4rem,19vw,7rem)] lg:text-[clamp(7.5rem,14.5vw,11.5rem)]' },
  { cell: 'col-span-2 lg:col-span-4', name: 'text-2xl lg:text-3xl', price: 'text-6xl lg:text-7xl' },
  { cell: 'lg:col-span-2', name: 'text-xl', price: 'text-4xl lg:text-5xl' },
] as const

const step = (i: number) => (i === 0 ? STEPS[0] : i < 3 ? STEPS[1] : STEPS[2])

/** What the shop sells and from how much, biggest department first. Expects the rows sorted by stock. */
export function CategoryPrices({ rows, title }: { rows: CategoryPrice[]; title: string }) {
  if (!rows.length) return null

  return (
    <section aria-labelledby="home-departments" className="band-sun">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
        <h2 id="home-departments" className="heading-display mb-10 text-5xl md:mb-14 md:text-7xl">{title}</h2>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-10 lg:gap-x-8 lg:gap-y-12">
          {rows.map((row, i) => (
            <li key={row.slug} className={step(i).cell}>
              <TransitionLink href={`/catalog?category=${encodeURIComponent(row.slug)}`} className="group block outline-offset-8">
                <span className={`heading-display block ${step(i).name}`}>
                  <span className="link-lux">{row.name}</span>
                </span>
                <span className={`heading-display block whitespace-nowrap pt-2 leading-[0.9] ${step(i).price}`}>{row.from}</span>
                <span className="mt-2 block text-[1.0625rem] text-muted-foreground">{row.pieces}</span>
              </TransitionLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
