import { SkeletonCard } from '@/components/ui/SkeletonCard'

export default function CatalogLoading() {
  return (
    <div className="min-h-screen bg-background pt-20">
      <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 md:pt-20 lg:px-8">
        <div className="skeleton-shimmer h-2.5 w-32 animate-shimmer" />
        <div className="skeleton-shimmer mt-8 h-16 w-2/3 animate-shimmer md:h-24" />
        <div className="mt-10 h-px bg-gold/30 md:mt-14" />
        <div className="flex gap-8 py-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton-shimmer h-4 w-20 animate-shimmer" />
          ))}
        </div>
        <div className="h-px bg-gold/15" />
      </div>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14 lg:px-8">
        <div className="flex gap-14">
          <aside className="hidden w-56 shrink-0 border-t border-gold/25 lg:block xl:w-60">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="border-b border-gold/15 py-4">
                <div className="skeleton-shimmer h-2.5 w-24 animate-shimmer" />
              </div>
            ))}
          </aside>
          <div className="flex-1">
            <div className="mb-10 h-px bg-gold/15" />
            <div className="grid grid-cols-1 gap-x-8 gap-y-16 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
