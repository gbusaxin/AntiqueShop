import type { MetadataRoute } from 'next'
import { SITE_NAME } from '@/lib/seo'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Porcelain & Antiques`,
    short_name: SITE_NAME,
    description: 'Antique and vintage porcelain, crystal, pewter and clocks — one-of-a-kind pieces.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0F442E',
    theme_color: '#0F442E',
    icons: [{ src: '/brand-icon.png', sizes: '512x512', type: 'image/png', purpose: 'any' }],
  }
}
