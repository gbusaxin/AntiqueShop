'use client'

import type { ReactNode } from 'react'

/**
 * Goes between <main> and the page. When the page has not arrived yet, React retries whatever stands right above it;
 * retrying a plain tag breaks hydration (error #418, the whole page is drawn again), retrying a component does not.
 */
export function PageSlot({ children }: { children: ReactNode }) {
  return children
}
