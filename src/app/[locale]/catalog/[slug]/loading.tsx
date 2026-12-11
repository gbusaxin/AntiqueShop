export default function ProductLoading() {
  return (
    <div className="min-h-screen bg-background pt-20">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14 lg:px-8">
        <div className="skeleton-shimmer mb-10 h-2.5 w-48 animate-shimmer" />
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="skeleton-shimmer aspect-[4/5] max-h-[min(72vh,42rem)] w-full animate-shimmer lg:col-span-7" />
          <div className="lg:col-span-5">
            <div className="skeleton-shimmer h-4 w-28 animate-shimmer" />
            <div className="skeleton-shimmer mt-6 h-12 w-full animate-shimmer" />
            <div className="skeleton-shimmer mt-3 h-12 w-2/3 animate-shimmer" />
            <div className="mt-8 space-y-[3px]">
              <div className="h-px bg-gold/40" />
              <div className="h-px bg-gold/20" />
            </div>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex justify-between border-b border-gold/10 py-4">
                <div className="skeleton-shimmer h-2.5 w-20 animate-shimmer" />
                <div className="skeleton-shimmer h-3 w-24 animate-shimmer" />
              </div>
            ))}
            <div className="skeleton-shimmer mt-8 h-12 w-40 animate-shimmer" />
            <div className="skeleton-shimmer mt-8 h-[3.75rem] w-full animate-shimmer" />
          </div>
        </div>
      </div>
    </div>
  )
}
