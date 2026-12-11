'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import NextLink from 'next/link'
import { createBrowserClient } from '@supabase/ssr'
import { User, ShoppingBag, Settings, LogOut, ChevronDown } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'

interface UserMenuProps {
  user: { email: string; isAdmin: boolean }
  locale: string
}

export function UserMenu({ user, locale }: UserMenuProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const t = useTranslations('nav')

  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  async function signOut() {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
    await supabase.auth.signOut()
    router.push(`/${locale}`)
    router.refresh()
  }

  const initial = user.email[0]?.toUpperCase() ?? t('account').charAt(0).toUpperCase()

  return (
    <div
      className="relative"
      ref={ref}
      onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="user-menu"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 text-[var(--fg-muted)] transition-colors hover:text-[var(--accent)]"
        aria-label={t('accountMenu')}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-gold/40 bg-[var(--fg)] font-display text-[13px] font-semibold text-[var(--bg)] transition-transform duration-300 hover:scale-105">
          {initial}
        </span>
        <ChevronDown size={13} aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id="user-menu"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-11 z-50 min-w-[200px] border border-gold/20 bg-card py-1 shadow-[var(--shadow-lux)]"
          >
            <p className="truncate border-b border-[var(--border)] px-4 py-2 text-[10px] text-[var(--fg-muted)]">
              {user.email}
            </p>
            <Link
              href="/account/orders"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-[12px] text-[var(--fg)] transition-colors hover:bg-gold/10 hover:text-gold"
            >
              <ShoppingBag size={13} />
              {t('myOrders')}
            </Link>
            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-[12px] text-[var(--fg)] transition-colors hover:bg-gold/10 hover:text-gold"
            >
              <User size={13} />
              {t('profile')}
            </Link>
            {user.isAdmin && (
              <NextLink
                href="/admin"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2.5 text-[12px] text-[var(--fg)] transition-colors hover:bg-gold/10 hover:text-gold"
              >
                <Settings size={13} />
                {t('admin')}
              </NextLink>
            )}
            <button
              type="button"
              onClick={signOut}
              className="flex w-full items-center gap-2.5 border-t border-[var(--border)] px-4 py-2.5 text-[12px] text-[var(--fg)] transition-colors hover:bg-red-500/10 hover:text-red-700 dark:hover:text-red-400"
            >
              <LogOut size={13} />
              {t('logout')}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
