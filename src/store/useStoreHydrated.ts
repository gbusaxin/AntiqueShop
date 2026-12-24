'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { useCollectionStore } from './collectionStore'

/** True once the persisted collection (favorites / recently viewed) has been read from localStorage. */
export function useCollectionHydrated() {
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const unsubscribe = useCollectionStore.persist.onFinishHydration(() => setHydrated(true))
    if (useCollectionStore.persist.hasHydrated()) setHydrated(true)
    return unsubscribe
  }, [])

  return hydrated
}

const neverChanges = () => () => {}

/** False on the server and while its page is being taken over: the cart is kept in the browser, so nobody knows it before that. */
export function useCartHydrated() {
  return useSyncExternalStore(neverChanges, () => true, () => false)
}
