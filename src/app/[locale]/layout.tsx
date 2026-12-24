import { NextIntlClientProvider } from 'next-intl'
import { getMessages, setRequestLocale } from 'next-intl/server'
import { CartProvider } from '@/components/providers/CartProvider'
import { RegionProvider } from '@/components/providers/RegionProvider'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { CookieBanner } from '@/components/CookieBanner'
import { MotionProvider } from '@/components/providers/MotionProvider'
import { ViewTransitionsProvider } from '@/components/transitions/ViewTransitions'
import { createClient } from '@/lib/supabaseServer'
import { Toaster } from 'sonner'
import { cookies } from 'next/headers'
import { DocumentShell } from '@/components/DocumentShell'
import { notFound } from 'next/navigation'
import { routing } from '@/i18n/routing'
import { Suspense } from 'react'
import { MarketingTags } from '@/components/analytics/MarketingTags'
import { PageSlot } from '@/components/PageSlot'

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!(routing.locales as readonly string[]).includes(locale)) notFound()
  setRequestLocale(locale)
  const supabasePromise = createClient()
  const [messages, { data: { user: authUser } }] = await Promise.all([
    getMessages({ locale }),
    supabasePromise.then((supabase) => supabase.auth.getUser()),
  ])
  const supabase = await supabasePromise
  const consentCookie = (await cookies()).get('cookie_consent')?.value

  let navUser: { email: string; isAdmin: boolean } | null = null
  if (authUser) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', authUser.id)
      .single()
    navUser = {
      email: authUser.email ?? '',
      isAdmin: profile?.role === 'admin',
    }
  }

  return (
    <DocumentShell lang={locale}>
    <NextIntlClientProvider messages={messages} locale={locale}>
      <RegionProvider>
        <CartProvider>
          <MotionProvider>
            <ViewTransitionsProvider>
              <div className="storefront relative flex min-h-screen flex-col">
                <Navbar locale={locale} user={navUser} />
                <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none"><PageSlot>{children}</PageSlot></main>
                <Footer />
                <CookieBanner initialConsent={consentCookie === 'accepted' || consentCookie === 'declined' ? consentCookie : null} />
                <Suspense fallback={null}>
                  <MarketingTags />
                </Suspense>
                <Toaster
                  position="bottom-right"
                  style={{ fontFamily: 'inherit' }}
                  mobileOffset={{ bottom: 'calc(1rem + var(--buy-bar-h, 0px))' }}
                  toastOptions={{
                    className: '!rounded-none !border !border-gold/30 !bg-card !text-foreground !text-base !shadow-[var(--shadow-lux)]',
                    classNames: { actionButton: '!h-auto !rounded-none !bg-transparent !px-2 !py-1 !text-base !text-gold !underline !underline-offset-4' },
                  }}
                />
              </div>
            </ViewTransitionsProvider>
          </MotionProvider>
        </CartProvider>
      </RegionProvider>
    </NextIntlClientProvider>
    </DocumentShell>
  )
}
