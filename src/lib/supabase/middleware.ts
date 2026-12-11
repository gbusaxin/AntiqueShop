import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

/** Refreshes the session cookie; with `requireAdmin`, also redirects anyone who is not an admin (defense in depth) */
export async function updateSupabaseSession(request: NextRequest, { requireAdmin = false } = {}) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  if (!requireAdmin) return response

  let denied: string | null = user ? null : `/en/auth/login?next=${encodeURIComponent(request.nextUrl.pathname)}`
  if (user) {
    const { data: profile, error } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
    if (error || profile?.role !== 'admin') denied = '/en/account/orders'
  }
  if (!denied) return response

  const redirect = NextResponse.redirect(new URL(denied, request.url))
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
  return redirect
}
