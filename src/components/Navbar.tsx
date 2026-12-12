'use client'

import { useState, useEffect, useRef } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { TransitionLink } from '@/components/transitions/ViewTransitions'
import { useCartStore } from '@/store/cartStore'
import { useTheme } from 'next-themes'
import { ShoppingBag, Heart, Menu, X, Sun, Moon } from 'lucide-react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { UserMenu } from '@/components/UserMenu'
import { Crest } from '@/components/ui/Crest'
import { useCollectionStore } from '@/store/collectionStore'
import { useCollectionHydrated } from '@/store/useStoreHydrated'

const LOCALES = ['en', 'ru', 'de'] as const
const EASE = [0.22, 1, 0.36, 1] as const

interface NavbarProps {
  locale: string
  user: { email: string; isAdmin: boolean } | null
}

function Wordmark() {
  return (
    <span className="flex items-center gap-2 min-[360px]:gap-3">
      <Crest size={34} draw />
      {/* A notch smaller on 320px phones so the wordmark and the header icons fit on one line */}
      <span className="font-display text-[1.2rem] leading-none tracking-[0.01em] text-foreground min-[360px]:text-[1.4rem] xl:text-[1.55rem]">
        Vintag<span className="italic">Empire</span>
      </span>
    </span>
  )
}

export function Navbar({ locale, user }: NavbarProps) {
  const t = useTranslations('nav')
  const activeLocale = useLocale()
  const totalItems = useCartStore((s) => s.totalItems)
  const favoritesCount = useCollectionStore((s) => s.favorites.length)
  const collectionHydrated = useCollectionHydrated()
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const [mounted, setMounted] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { resolvedTheme, setTheme } = useTheme()
  const reduceMotion = useReducedMotion()

  useEffect(() => { setMounted(true) }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close the mobile sheet on navigation and lock page scroll while it is open
  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggleRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const isActive = (href: string) => href === '/'
    ? pathname === '/'
    : pathname === href || pathname.startsWith(`${href}/`)

  const navLinks = [
    { href: '/', label: t('home') },
    { href: '/catalog', label: t('catalog') },
    { href: '/about', label: t('about') },
    { href: '/contacts', label: t('contacts') },
  ]

  const mobileLinks = [...navLinks, { href: '/favorites', label: t('favorites') }]
  const iconButton = 'relative flex h-10 w-10 items-center justify-center text-foreground/80 transition-colors duration-300 hover:text-foreground'
  const badge = 'num absolute right-0.5 top-0.5 min-w-[14px] text-center text-[0.75rem] font-semibold leading-none text-gold'

  return (
    <header
      data-scrolled={scrolled}
      data-menu={open}
      className="header-bar fixed top-0 z-50 w-full"
      style={{ viewTransitionName: 'site-header' }}
      // The open mobile sheet covers the page, so close it once keyboard focus leaves the header (WCAG 2.4.11)
      onBlur={(event) => { if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[60] focus:bg-card focus:px-4 focus:py-2 focus:text-base focus:text-foreground focus:shadow-[var(--shadow-lux)]"
      >
        {t('skipToContent')}
      </a>
      {/* Opaque ground (no glass): reaches 8px above the header so the condensed state leaves no gap */}
      <div aria-hidden="true" className="header-ground pointer-events-none absolute inset-x-0 -top-2 bottom-0 bg-background" />
      <span aria-hidden="true" className="header-rule pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gold/25" />
      <div className="relative mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <TransitionLink href="/" className="group" aria-label="VintagEmpire">
          <Wordmark />
        </TransitionLink>

        <nav className="hidden items-center gap-6 lg:flex xl:gap-9">
          {navLinks.map(({ href, label }) => {
            const active = isActive(href)
            return (
              <TransitionLink
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`link-lux smallcaps py-1.5 text-[1rem] transition-colors xl:text-[1.0625rem] duration-300 hover:text-foreground ${
                  active ? 'font-medium text-foreground' : 'text-muted-foreground'
                }`}
              >
                {label}
              </TransitionLink>
            )
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <div className="mr-2 hidden items-center gap-1 lg:flex">
            {LOCALES.map((l, i) => (
              <span key={l} className="flex items-center gap-1">
                {i > 0 && <span aria-hidden="true" className="h-3 w-px bg-gold/25" />}
                <button
                  data-testid={`locale-${l}`}
                  type="button"
                  aria-label={t('switchLanguage', { language: l.toUpperCase() })}
                  aria-pressed={l === activeLocale}
                  onClick={() => router.replace(pathname, { locale: l })}
                  className={`min-h-6 min-w-6 px-1.5 py-1 smallcaps transition-colors ${
                    l === activeLocale
                      ? 'font-semibold text-gold'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {l}
                </button>
              </span>
            ))}
          </div>

          <button
            data-testid="theme-toggle"
            type="button"
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            className={iconButton}
            aria-label={t('toggleTheme')}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={mounted && resolvedTheme === 'dark' ? 'sun' : 'moon'}
                initial={{ opacity: 0, rotate: -30 }}
                animate={{ opacity: 1, rotate: 0 }}
                exit={{ opacity: 0, rotate: 30 }}
                transition={{ duration: 0.25, ease: EASE }}
                className="flex"
              >
                {mounted && resolvedTheme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
              </motion.span>
            </AnimatePresence>
          </button>

          <TransitionLink
            href="/favorites"
            data-testid="favorites-link"
            aria-label={collectionHydrated && favoritesCount > 0 ? `${t('favorites')} (${favoritesCount})` : t('favorites')}
            aria-current={isActive('/favorites') ? 'page' : undefined}
            className={`${iconButton} !hidden sm:!flex`}
          >
            <Heart size={18} aria-hidden="true" />
            <AnimatePresence>
              {collectionHydrated && favoritesCount > 0 && (
                <motion.span
                  key={favoritesCount}
                  aria-hidden="true"
                  initial={{ y: 4, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -4, opacity: 0 }}
                  transition={{ duration: 0.4, ease: EASE }}
                  className={badge}
                >
                  {favoritesCount > 9 ? '9+' : favoritesCount}
                </motion.span>
              )}
            </AnimatePresence>
          </TransitionLink>

          <TransitionLink
            href="/cart"
            data-testid="cart-link"
            aria-label={totalItems > 0 ? `${t('cart')} (${totalItems})` : t('cart')}
            className={iconButton}
          >
            <ShoppingBag size={19} aria-hidden="true" />
            <AnimatePresence>
              {totalItems > 0 && (
                <motion.span
                  key={totalItems}
                  aria-hidden="true"
                  initial={{ y: 4, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -4, opacity: 0 }}
                  transition={{ duration: 0.4, ease: EASE }}
                  className={badge}
                >
                  {totalItems > 9 ? '9+' : totalItems}
                </motion.span>
              )}
            </AnimatePresence>
          </TransitionLink>

          {user ? (
            <div className="ml-1">
              <UserMenu user={user} locale={locale} />
            </div>
          ) : (
            <TransitionLink
              href="/auth/login"
              className="btn-ghost ml-2 hidden !min-h-10 !px-5 !py-1.5 lg:inline-flex"
            >
              {t('login')}
            </TransitionLink>
          )}

          <button
            ref={toggleRef}
            type="button"
            className={`${iconButton} lg:hidden`}
            onClick={() => setOpen((v) => !v)}
            aria-label={t('toggleMenu')}
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          // A curtain drawn down from the header (clip-path), then the titles rise out of their own lines
          <motion.nav
            id="mobile-menu"
            initial={{ clipPath: reduceMotion ? 'inset(0 0 0% 0)' : 'inset(0 0 100% 0)', opacity: reduceMotion ? 0 : 1 }}
            animate={{ clipPath: 'inset(0 0 0% 0)', opacity: 1, transition: { duration: 0.7, ease: EASE } }}
            exit={{ clipPath: reduceMotion ? 'inset(0 0 0% 0)' : 'inset(0 0 100% 0)', opacity: reduceMotion ? 0 : 1, transition: { duration: 0.45, ease: EASE } }}
            className="relative border-t border-gold/15 bg-background lg:hidden"
          >
            <motion.div
              initial="hidden"
              animate="show"
              variants={{ show: { transition: { staggerChildren: 0.055, delayChildren: 0.18 } } }}
              className="flex max-h-[calc(100dvh-4.5rem)] min-h-[calc(100dvh-4.5rem)] flex-col overflow-y-auto px-6 py-8"
            >
              {mobileLinks.map(({ href, label }, i) => (
                <TransitionLink
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={isActive(href) ? 'page' : undefined}
                  className={`flex items-baseline gap-4 overflow-hidden border-b border-gold/15 py-4 ${isActive(href) ? 'text-gold' : 'text-foreground'}`}
                >
                  <motion.span
                    aria-hidden="true"
                    variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.6 } } }}
                    className="num text-[0.6875rem] tracking-label text-muted-foreground"
                  >
                    {String(i + 1).padStart(2, '0')}
                  </motion.span>
                  <motion.span
                    variants={{ hidden: { y: '110%' }, show: { y: 0, transition: { duration: 0.8, ease: EASE } } }}
                    className="heading-display block text-4xl"
                  >
                    {label}
                  </motion.span>
                </TransitionLink>
              ))}
              <motion.div
                variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.6, delay: 0.2 } } }}
                className="mt-10 flex flex-wrap items-center justify-between gap-6"
              >
                {!user && (
                  <TransitionLink href="/auth/login" onClick={() => setOpen(false)} className="btn-lux">
                    {t('login')}
                  </TransitionLink>
                )}
                <div className="flex items-center gap-2">
                  {LOCALES.map((l) => (
                    <button
                      key={l}
                      type="button"
                      aria-label={t('switchLanguage', { language: l.toUpperCase() })}
                      aria-pressed={l === activeLocale}
                      onClick={() => {
                        router.replace(pathname, { locale: l })
                        setOpen(false)
                      }}
                      className={`min-h-10 min-w-10 smallcaps ${
                        l === activeLocale ? 'font-semibold text-gold' : 'text-muted-foreground'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
