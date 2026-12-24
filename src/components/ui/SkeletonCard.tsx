/** Holds a ProductCard's place while pieces load: the shelf is already there. */
export function SkeletonCard() {
  return (
    <div aria-hidden="true">
      <div className="aspect-square px-[14%] pt-[20%]">
        <div className="skeleton-shimmer h-full animate-shimmer" />
      </div>
      <div className="shelf" />
      <div className="skeleton-shimmer mt-4 h-7 w-1/4 animate-shimmer" />
      <div className="skeleton-shimmer mt-3 h-4 w-4/5 animate-shimmer" />
    </div>
  )
}
