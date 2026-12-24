'use client'

import { useCallback, useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase'
import { getLocalizedField } from '@/lib/getLocalizedField'
import { useCartStore } from '@/store/cartStore'
import type { Locale } from '@/types'

/**
 * The cart waits in the browser, sometimes for weeks: meanwhile a piece may have been sold or got another price.
 * Takes over what the shop says now, on opening the page and whenever the returned function is called, and tells the buyer.
 */
export function useFreshCart(locale: Locale) {
  const t = useTranslations('cart')

  const refresh = useCallback(async () => {
    const ids = useCartStore.getState().items.map((item) => item.product.id)
    if (!ids.length) return
    const { data } = await createClient().from('products').select('id, price_eur').in('id', ids).eq('is_available', true)
    if (!data) return // no connection: the server checks every order again anyway
    const prices = new Map(data.map((row) => [row.id as string, row.price_eur as number]))
    // The cart as it is after the request, not before it
    const { items, addItem, removeItem } = useCartStore.getState()
    for (const { product, priceEur } of items) {
      const price = prices.get(product.id)
      if (price === priceEur) continue
      const name = getLocalizedField(product as unknown as Record<string, string | null | undefined>, 'name', locale)
      if (price === undefined) removeItem(product.id)
      else addItem(product, price)
      toast(t(price === undefined ? 'sold' : 'repriced', { name }), { duration: 10_000 })
    }
  }, [locale, t])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return refresh
}
