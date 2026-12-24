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
      <body className="flex min-h-screen items-center justify-center bg-[#0F442E] px-4 text-white" style={{ fontFamily: 'Georgia, serif' }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md text-center"
        >
          <p className="mb-6 text-8xl font-bold">500</p>
          <h1 className="text-3xl mb-4">Something went wrong</h1>
          <p className="text-[#CFE0D6] mb-8 text-sm leading-relaxed">
            An unexpected error occurred. We have been notified and are working to resolve it.
          </p>
          <button
            onClick={reset}
            className="inline-block bg-[#F2BC3B] px-8 py-3 text-lg font-bold text-[#0F442E] transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Try Again
          </button>
        </motion.div>
      </body>
    </html>
  )
}
