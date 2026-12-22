import type { MetadataRoute } from 'next'
import { site } from '@/lib/site'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${site.name} — ${site.tagline}`,
    short_name: site.name,
    description: site.description,
    start_url: '/',
    id: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#141416',
    theme_color: '#141416',
    categories: ['entertainment', 'news', 'sports', 'music'],
    icons: [
      { src: '/pwa-icon/192', type: 'image/png', sizes: '192x192', purpose: 'any' },
      { src: '/pwa-icon/512', type: 'image/png', sizes: '512x512', purpose: 'any' },
      { src: '/pwa-icon/maskable', type: 'image/png', sizes: '512x512', purpose: 'maskable' },
      { src: '/icon.svg', type: 'image/svg+xml', sizes: 'any' },
    ],
    shortcuts: [
      { name: 'Live scores', url: '/category/sport#scores' },
      { name: 'Box office', url: '/box-office' },
      { name: 'Poster Reveal', url: '/play' },
      { name: 'Search', url: '/search' },
    ],
  }
}
