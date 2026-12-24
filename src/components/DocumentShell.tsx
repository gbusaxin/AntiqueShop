import { Commissioner, Inter, Noto_Serif_Display } from 'next/font/google'
import { ThemeProvider } from '@/components/providers/ThemeProvider'
import { PostHogProvider } from '@/components/providers/PostHogProvider'

// Headings and prices: a high-contrast book face with Cyrillic, one weight. Everything else: a quiet humanist sans.
// Cyrillic stays preloaded although en/de never use it: without the preload /ru swaps late and re-wraps.
const display = Noto_Serif_Display({ weight: '500', subsets: ['latin', 'cyrillic'], variable: '--font-display', display: 'swap' })
const text = Commissioner({ subsets: ['latin', 'cyrillic'], variable: '--font-text', display: 'swap' })
// Admin only: not preloaded, so storefront pages never download it
const inter = Inter({ subsets: ['latin', 'cyrillic'], variable: '--font-inter', display: 'swap', preload: false })

/**
 * <html>/<body> with fonts and app-wide providers. Rendered by the locale layout (so `lang` matches
 * the URL — the root layout can't know it) and by the admin layout.
 */
export function DocumentShell({ lang, children }: { lang: string; children: React.ReactNode }) {
  return (
    <html lang={lang} suppressHydrationWarning>
      <body className={`${display.variable} ${text.variable} ${inter.variable} antialiased`}>
        <ThemeProvider>
          <PostHogProvider>{children}</PostHogProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
