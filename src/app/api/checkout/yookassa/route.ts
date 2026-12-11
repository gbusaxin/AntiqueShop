import { NextResponse } from 'next/server'
import { prepareOrder, checkoutError } from '@/lib/checkout'
import { cancelOrder } from '@/lib/orders'
import { YOOKASSA_METHOD_TYPES } from '@/lib/getPaymentProvidersForRegion'
import { getProviderAvailability } from '@/lib/paymentConfig'
import { getSiteOrigin } from '@/lib/siteOrigin'
import { getFreshRates } from '@/lib/exchangeRates'
import { errorSummary, minorToValue, rubAmounts } from '@/lib/checkoutMoney'
import { rateLimit, getClientIp } from '@/lib/rateLimit'

const YOOKASSA_API = 'https://api.yookassa.ru/v3/payments'

export async function POST(request: Request) {
  const ip = getClientIp(request)
  const { allowed, retryAfter } = await rateLimit(`checkout:yk:${ip}`, 10, 60 * 60 * 1000)
  if (!allowed) return checkoutError('rate_limited', 429, { 'Retry-After': String(retryAfter) })

  if (!getProviderAvailability().yookassa) {
    console.error('[yookassa checkout] YOOKASSA_SHOP_ID / YOOKASSA_SECRET_KEY are not set')
    return checkoutError('not_configured', 503)
  }
  const shopId = process.env.YOOKASSA_SHOP_ID as string
  const secretKey = process.env.YOOKASSA_SECRET_KEY as string

  const prepared = await prepareOrder(request, 'yookassa', 'RUB')
  if (prepared instanceof NextResponse) return prepared
  const { supabase, orderId, items, productMap, email, locale, paymentMethodId } = prepared

  try {
    // Never charge at a guessed rate: without a current one the buyer is asked to contact the shop
    const rubRate = (await getFreshRates())?.RUB
    if (typeof rubRate !== 'number' || !Number.isFinite(rubRate) || rubRate <= 0) {
      console.error('[yookassa checkout] no current EUR→RUB rate, refusing to charge')
      await cancelOrder(supabase, orderId)
      return checkoutError('not_configured', 503)
    }

    // Each line is rounded first and the total is their sum: YooKassa rejects receipts that don't add up
    const { unitKopecks, totalKopecks } = rubAmounts(
      items.map((i) => ({ priceEur: productMap.get(i.productId)!.price_eur, quantity: i.quantity })),
      rubRate
    )
    const totalRub = minorToValue(totalKopecks)

    const { error: totalError } = await supabase
      .from('orders')
      .update({ total_local: totalRub, exchange_rate: rubRate })
      .eq('id', orderId)
    // The webhook checks the paid amount against total_local, so it must be stored before charging
    if (totalError) throw totalError

    const ykResponse = await fetch(YOOKASSA_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(`${shopId}:${secretKey}`).toString('base64')}`,
        // One payment per order even if the request is retried
        'Idempotence-Key': `order-${orderId}`,
      },
      body: JSON.stringify({
        amount: { value: totalRub, currency: 'RUB' },
        confirmation: {
          type: 'redirect',
          // YooKassa returns here after success and after cancellation alike; the page asks for the real status
          return_url: `${getSiteOrigin(request)}/${locale}/checkout/success?orderId=${orderId}`,
        },
        payment_method_data: { type: YOOKASSA_METHOD_TYPES.get(paymentMethodId) ?? 'bank_card' },
        capture: true,
        description: `Заказ VintagEmpire №${orderId.slice(0, 8).toUpperCase()}`,
        metadata: { orderId },
        receipt: {
          customer: { email },
          items: items.map((item, n) => {
            const p = productMap.get(item.productId)!
            return {
              description: (p.name_ru ?? p.name_en ?? 'Антикварный предмет').slice(0, 128),
              quantity: String(item.quantity),
              amount: { value: minorToValue(unitKopecks.at(n) ?? 0), currency: 'RUB' },
              vat_code: 1,
            }
          }),
        },
      }),
    })

    const ykData = await ykResponse.json()
    if (!ykResponse.ok || !ykData.confirmation?.confirmation_url) {
      console.error('[yookassa checkout]', ykResponse.status, ykData?.code, ykData?.description)
      await cancelOrder(supabase, orderId)
      return checkoutError('provider_error', 502)
    }

    await supabase.from('orders').update({ payment_session_id: ykData.id }).eq('id', orderId)
    return NextResponse.json({ url: ykData.confirmation.confirmation_url })
  } catch (err) {
    console.error('[yookassa checkout]', errorSummary(err))
    await cancelOrder(supabase, orderId)
    return checkoutError('server_error', 500)
  }
}
