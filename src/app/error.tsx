'use client'

import { useEffect } from 'react'
import { motion } from 'framer-motion'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[GlobalError]', error)
  }, [error])

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#F2EDE2] px-4 text-[#1B1A17]" style={{ fontFamily: '"EB Garamond", Garamond, Georgia, serif' }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md text-center"
        >
          <p className="mb-6 text-6xl italic text-[#1F3D2D]">500</p>
          <h1 className="text-3xl mb-4">Something went wrong</h1>
          <p className="text-[#5A554B] mb-8 text-sm leading-relaxed">
            An unexpected error occurred. We have been notified and are working to resolve it.
          </p>
          <button
            onClick={reset}
            className="inline-block bg-[#1F3D2D] px-8 py-3 text-sm uppercase tracking-[0.12em] text-[#FAF7F0] transition-colors hover:bg-[#1B1A17] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F3D2D]"
          >
            Try Again
          </button>
        </motion.div>
      </body>
    </html>
  )
}
