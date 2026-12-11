// Money math (and safe error logging) shared by the checkout routes and the webhooks.
// Pure: no imports, so it runs in a plain unit test and anything can import it without cycles.
// Amounts are compared and summed in integer minor units (cents, kopecks), never as floats.

/** 12.345 → 1235. Accepts the string amounts providers send ("12.35"). */
export const toMinor = (amount: number | string): number => Math.round(Number(amount) * 100)

/** 1235 → "12.35", the amount format YooKassa expects */
export const minorToValue = (minor: number): string => (minor / 100).toFixed(2)

/**
 * RUB price per unit of each line and the order total. Each line is rounded first and the total is the sum
 * of the rounded lines, so a YooKassa receipt always adds up to the payment amount.
 */
export function rubAmounts(items: { priceEur: number; quantity: number }[], rubPerEur: number) {
  const unitKopecks = items.map((i) => toMinor(i.priceEur * rubPerEur))
  const totalKopecks = items.reduce((sum, i, n) => sum + (unitKopecks.at(n) ?? 0) * i.quantity, 0)
  return { unitKopecks, totalKopecks }
}

/** A provider's amount matches what the order expects, in the same currency (case-insensitive) */
export function amountMatches(
  paid: { amount: number | string; currency: string },
  expected: { amount: number | string; currency: string }
): boolean {
  return paid.currency.toUpperCase() === expected.currency.toUpperCase() && toMinor(paid.amount) === toMinor(expected.amount)
}

/** What may be logged about an error: code and message only. Row contents and provider bodies carry buyers' PII. */
export function errorSummary(err: unknown): string {
  const e = err as { code?: unknown; message?: unknown; statusCode?: unknown } | null
  return [e?.code, e?.statusCode, e?.message].filter((v) => v != null && v !== '').join(' ') || 'unknown error'
}
