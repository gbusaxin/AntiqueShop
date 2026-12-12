import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabaseServer'
import { getSiteOrigin } from '@/lib/siteOrigin'
import { routing } from '@/i18n/routing'

// Legacy landing route for links sent before /auth/confirm/[flow] existed

export async function GET(request: NextRequest, { params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params
  // Unchecked, a locale of "%2F%2Fevil.com" made the redirect below leave the site (open redirect)
  const locale = (routing.locales as readonly string[]).includes(rawLocale) ? rawLocale : routing.defaultLocale
  const url = new URL(request.url)
  const next = url.searchParams.get('next') === '/auth/reset-password' ? '/auth/reset-password' : '/auth/verify'
  const destination = new URL(`/${locale}${next}`, getSiteOrigin(request))
  const code = url.searchParams.get('code')

  if (code && !url.searchParams.has('error')) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(destination)
  }

  destination.searchParams.set('error', 'invalid_link')
  return NextResponse.redirect(destination)
}
