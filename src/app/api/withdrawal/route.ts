import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabaseServer'
import { rateLimit, getClientIp } from '@/lib/rateLimit'
import { isValidEmail, sanitizeString } from '@/lib/validation'
import { notifyAdminContactRequest, sendWithdrawalReceipt } from '@/lib/email'
import { routing } from '@/i18n/routing'

/** "Withdraw from contract": EU law (Art. 11a of Directive 2011/83/EU, § 356a BGB) wants it without an account or a reason, and a receipt at once */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const name = sanitizeString(body?.name, 100)
  const order = sanitizeString(body?.order, 500)
  const email = sanitizeString(body?.email, 254)
  if (!name || !order || !isValidEmail(email)) {
    return NextResponse.json({ error: 'Missing or invalid fields' }, { status: 400 })
  }

  const { allowed, retryAfter } = await rateLimit(`withdrawal:${getClientIp(request)}`, 5, 15 * 60 * 1000)
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } }
    )
  }

  const locale = routing.locales.find((known) => known === body.locale) ?? routing.defaultLocale
  // The hour decides whether the 14 days were kept, so the time zone is written out beside it
  const received = new Date().toLocaleString(locale === 'en' ? 'en-GB' : locale, { dateStyle: 'long', timeStyle: 'long', timeZone: 'Europe/Berlin' })
  const message = `WITHDRAWAL FROM CONTRACT\nOrder: ${order}\nReceived: ${received}`

  const supabase = createAdminClient()
  const { data: saved, error } = await supabase
    .from('contact_requests')
    .insert({ name, email, locale, message })
    .select('id')
    .single()
  if (error) {
    // error.details can echo the visitor's row (PII): log only code and message
    console.error('[withdrawal]', error.code, error.message)
    return NextResponse.json({ error: 'Failed to save the withdrawal' }, { status: 500 })
  }

  // Anybody can type in a stranger's address: past three letters a day the statement is still kept, only not e-mailed
  const { allowed: mayWrite } = await rateLimit(`withdrawal-to:${email.toLowerCase()}`, 3, 24 * 60 * 60 * 1000)
  const emailed = mayWrite && (await sendWithdrawalReceipt({ to: email, locale, name, order, received }))
  if (!emailed) {
    await supabase
      .from('contact_requests')
      .update({ message: `${message}\n\nThe receipt e-mail was NOT sent. Send the buyer this text yourself, as soon as you can.` })
      .eq('id', saved.id)
  }
  await notifyAdminContactRequest({ name, email, message, subject: `WITHDRAWAL FROM CONTRACT: ${name}` })

  return NextResponse.json({ received, emailed })
}
