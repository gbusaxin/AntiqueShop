import { Inter, Vollkorn } from 'next/font/google'
import { ThemeProvider } from '@/components/providers/ThemeProvider'
import { PostHogProvider } from '@/components/providers/PostHogProvider'

// One face for the whole storefront: Vollkorn, a sturdy German book type (most of the stock is German), with Cyrillic.
// Cyrillic stays preloaded although en/de never use it: without the preload /ru swaps late and re-wraps.
const vollkorn = Vollkorn({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-vollkorn',
  display: 'swap',
})
// Admin only: not preloaded, so storefront pages never download it
const inter = Inter({ subsets: ['latin', 'cyrillic'], variable: '--font-inter', display: 'swap', preload: false })

/**
 * <html>/<body> with fonts and app-wide providers. Rendered by the locale layout (so `lang` matches
 * the URL — the root layout can't know it) and by the admin layout.
 */
export function DocumentShell({ lang, children }: { lang: string; children: React.ReactNode }) {
  return (
    <html lang={lang} suppressHydrationWarning>
      <body className={`${vollkorn.variable} ${inter.variable} antialiased`}>
        <ThemeProvider>
          <PostHogProvider>{children}</PostHogProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
