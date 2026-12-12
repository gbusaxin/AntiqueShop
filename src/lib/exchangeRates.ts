import { unstable_cache } from 'next/cache'
import { createAdminClient } from './supabaseServer'

const FALLBACK_RATES: Record<string, number> = {
  RUB: 95, USD: 1.08, GBP: 0.86, CNY: 7.8, JPY: 162, CHF: 0.95,
}

/** The provider publishes once a day; a rate older than two days is treated as missing */
const MAX_RATE_AGE_SECONDS = 2 * 86_400

/**
 * Current EUR-based rates (cached row, else fetched and cached), or null when none can be had.
 * Uncached: checkout charges real money with it, so it must never see the hardcoded fallback.
 */
export async function getFreshRates(): Promise<Record<string, number> | null> {
  try {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return null
    const supabase = createAdminClient()
    const { data: cached } = await supabase
      .from('exchange_rates')
      .select('rates, expires_at')
      .gte('expires_at', new Date().toISOString())
      .order('fetched_at', { ascending: false })
      .limit(1)
      .single()

    if (cached?.rates) return cached.rates as Record<string, number>

    // Keyless, has RUB, updated daily. (exchangerate.host /latest now redirects to an HTML docs page.)
    const response = await fetch('https://open.er-api.com/v6/latest/EUR', { cache: 'no-store' })
    if (!response.ok) return null

    const data = (await response.json()) as { result?: string; base_code?: string; time_last_update_unix?: number; rates?: Record<string, number> }
    const ageSeconds = Date.now() / 1000 - (data.time_last_update_unix ?? 0)
    if (data.result !== 'success' || data.base_code !== 'EUR' || !data.rates || ageSeconds > MAX_RATE_AGE_SECONDS) return null
    // A broken upstream (e.g. RUB=1) would be cached for an hour and undercharge every RU order
    const rub = data.rates.RUB
    if (!(rub > FALLBACK_RATES.RUB / 2 && rub < FALLBACK_RATES.RUB * 2)) return null

    const expiresAt = new Date(Date.now() + 3600 * 1000).toISOString()
    await supabase.from('exchange_rates').insert({ rates: data.rates, expires_at: expiresAt })

    return data.rates as Record<string, number>
  } catch {
    return null
  }
}

/** Rates for showing prices: falls back to approximate hardcoded rates so the catalogue always renders */
export const getExchangeRates = unstable_cache(
  async (): Promise<Record<string, number>> => (await getFreshRates()) ?? FALLBACK_RATES,
  ['exchange-rates'],
  { revalidate: 300 }
)
