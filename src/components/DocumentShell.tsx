import { EB_Garamond, Inter } from 'next/font/google'
import { ThemeProvider } from '@/components/providers/ThemeProvider'
import { PostHogProvider } from '@/components/providers/PostHogProvider'

// One book face for the whole storefront: display, text, small caps and old-style figures.
// Cyrillic stays preloaded although en/de never use it (52 KB): without the preload /ru swaps late and,
// because `font-size-adjust` (globals.css) defeats the metric-matched fallback, re-wraps (CLS 0.1 on Slow 4G).
const garamond = EB_Garamond({
  subsets: ['latin', 'cyrillic'],
  style: ['normal', 'italic'],
  variable: '--font-garamond',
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
      <body className={`${garamond.variable} ${inter.variable} antialiased`}>
        <ThemeProvider>
          <PostHogProvider>{children}</PostHogProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
