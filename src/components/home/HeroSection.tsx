import Image from 'next/image'
import { TransitionLink } from '@/components/transitions/ViewTransitions'

interface HeroSectionProps {
  /** One word, set across the whole width (.hero-word in globals.css) */
  title: string
  titleRest: string
  subtitle: string
  ctaLabel: string
  item?: { src: string; name: string; slug: string; price: string }
}

/** What the shop sells in one word, one sentence with the facts, one button, one big photo with its price. */
export function HeroSection({ title, titleRest, subtitle, ctaLabel, item }: HeroSectionProps) {
  return (
    <section data-testid="hero-section" className="band-brand overflow-hidden pt-[4.75rem]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:min-h-[min(calc(100svh-4.75rem),46rem)] lg:grid-cols-[3fr_2fr] lg:gap-x-12">
          <div className="hero-copy flex flex-col justify-between gap-5 pb-10 pt-2 lg:pb-14 lg:pt-8">
            <h1 data-testid="hero-title" className="heading-display">
              <span className="hero-word block overflow-hidden">
                <span className="hm-mask-up block">{title}</span>
              </span>{' '}
              <span className="hm-rise block text-[1.85rem] [animation-delay:200ms] sm:text-4xl lg:text-5xl">{titleRest}</span>
            </h1>

            <div className="hm-rise [animation-delay:300ms]">
              <p className="max-w-md text-balance text-xl leading-snug text-muted-foreground lg:text-2xl lg:leading-snug">{subtitle}</p>
              <TransitionLink href="/catalog" className="btn-lux mt-7 !min-h-14 !px-9 !text-xl">
                {ctaLabel}
              </TransitionLink>
            </div>
          </div>

          {item && (
            <TransitionLink
              href={`/catalog/${item.slug}`}
              className="group relative -mx-4 block aspect-[4/5] overflow-hidden sm:mx-0 lg:aspect-auto"
            >
              {/* The window is clipped, never the image's opacity: the LCP photo paints with the first frame */}
              <span className="hm-unveil absolute inset-0 block">
                <Image
                  src={item.src}
                  alt={item.name}
                  fill
                  priority
                  // LCP: `priority` alone preloads at Low, behind the font preloads and the scripts
                  fetchPriority="high"
                  sizes="(max-width: 1024px) 100vw, 500px"
                  className="object-cover transition-transform duration-700 ease-lux group-hover:scale-[1.03]"
                />
              </span>
              <span className="band-sun heading-display absolute bottom-0 left-0 px-5 pb-2 pt-3 text-4xl lg:text-5xl">{item.price}</span>
            </TransitionLink>
          )}
        </div>
      </div>
    </section>
  )
}
