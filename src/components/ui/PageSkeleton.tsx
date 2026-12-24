/** Shown while a page loads: the header's band and shelf, already in place, and the first lines beneath */
export default function PageSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <div className="band-sky pt-20">
        <div className="mx-auto max-w-7xl px-4 pb-6 pt-8 sm:px-6 md:pb-9 md:pt-14 lg:px-8">
          <div className="skeleton-shimmer h-12 w-64 max-w-full animate-shimmer md:h-24 md:w-[28rem]" />
        </div>
        <div className="shelf" />
      </div>
      <div className="mx-auto max-w-7xl space-y-5 px-4 py-12 sm:px-6 lg:px-8">
        {['w-full', 'w-5/6', 'w-2/3', 'w-3/4', 'w-1/2'].map((width) => (
          <div key={width} className={`skeleton-shimmer h-6 max-w-2xl animate-shimmer ${width}`} />
        ))}
      </div>
    </div>
  )
}
