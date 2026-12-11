import { notFound } from 'next/navigation'

// Unknown paths under a locale render [locale]/not-found.tsx (with the site chrome and the visitor's
// language) instead of falling through to the bare root 404.
export default function CatchAllNotFound() {
  notFound()
}
