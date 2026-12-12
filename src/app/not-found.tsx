import Link from 'next/link'

export default function RootNotFound() {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#F2EDE2] px-4 text-[#1B1A17]" style={{ fontFamily: '"EB Garamond", Garamond, Georgia, serif' }}>
        <div className="max-w-md text-center">
          <p className="mb-4 text-8xl italic text-[#1F3D2D]">404</p>
          <h1 className="mb-4 text-3xl">Page Not Found</h1>
          <p className="mb-8 text-sm leading-relaxed text-[#5A554B]">
            The page you are looking for does not exist.
          </p>
          <Link
            href="/en"
            className="inline-block bg-[#1F3D2D] px-8 py-3 text-sm uppercase tracking-[0.12em] text-[#FAF7F0] transition-colors hover:bg-[#1B1A17] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F3D2D]"
          >
            Go to Homepage
          </Link>
        </div>
      </body>
    </html>
  )
}
