import Link from 'next/link'

export default function RootNotFound() {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#0F442E] px-4 text-white" style={{ fontFamily: 'Georgia, serif' }}>
        <div className="max-w-md text-center">
          <p className="mb-4 text-8xl font-bold">404</p>
          <h1 className="mb-4 text-3xl">Page Not Found</h1>
          <p className="mb-8 text-sm leading-relaxed text-[#CFE0D6]">
            The page you are looking for does not exist.
          </p>
          <Link
            href="/en"
            className="inline-block bg-[#F2BC3B] px-8 py-3 text-lg font-bold text-[#0F442E] transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Go to Homepage
          </Link>
        </div>
      </body>
    </html>
  )
}
