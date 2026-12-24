import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Product } from '@/types'

export interface CartItem {
  product: Product
  quantity: number
  priceEur: number
}

interface CartState {
  items: CartItem[]
  totalEur: number
  totalItems: number
  addItem: (product: Product, priceEur: number, quantity?: number) => void
  removeItem: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
}

/** What the buyer typed at checkout, kept for this tab only (sessionStorage) until the order is placed */
export const CHECKOUT_FORM_KEY = 'checkout-form'

/** Every piece is one of a kind: checkout accepts exactly one of each */
export const MAX_QUANTITY = 1

function getTotals(items: CartItem[]) {
  return {
    totalEur: items.reduce((total, item) => total + item.priceEur * item.quantity, 0),
    totalItems: items.reduce((total, item) => total + item.quantity, 0),
  }
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      totalEur: 0,
      totalItems: 0,
      addItem: (product, priceEur, quantity = 1) =>
        set((state) => {
          const existingItem = state.items.find((item) => item.product.id === product.id)
          const items = existingItem
            ? state.items.map((item) =>
                item.product.id === product.id
                  ? { ...item, quantity: MAX_QUANTITY }
                  : item
              )
            : [...state.items, { product, priceEur, quantity: Math.min(quantity, MAX_QUANTITY) }]

          return { items, ...getTotals(items) }
        }),
      removeItem: (productId) =>
        set((state) => {
          const items = state.items.filter((item) => item.product.id !== productId)
          return { items, ...getTotals(items) }
        }),
      updateQuantity: (productId, quantity) =>
        set((state) => {
          const safeQuantity = Math.min(MAX_QUANTITY, Math.max(1, Math.floor(quantity)))
          const items = state.items.map((item) =>
            item.product.id === productId ? { ...item, quantity: safeQuantity } : item
          )
          return { items, ...getTotals(items) }
        }),
      // Called once the order is placed
      clearCart: () => {
        try {
          sessionStorage.removeItem(CHECKOUT_FORM_KEY)
        } catch {
          // Storage blocked: nothing was kept either
        }
        set({ items: [], totalEur: 0, totalItems: 0 })
      },
    }),
    {
      name: 'cart-storage',
      // v1: carts saved before the one-of-a-kind limit may hold quantities above 1
      version: 1,
      migrate: (persisted) => {
        const items = ((persisted as { items?: CartItem[] } | null)?.items ?? []).map((i) => ({ ...i, quantity: MAX_QUANTITY }))
        return { items, ...getTotals(items) } as CartState
      },
    }
  )
)
