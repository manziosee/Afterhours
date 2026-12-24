import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { Geist, Geist_Mono } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import { site } from '@/lib/site'
import { themeScript } from '@/components/theme-toggle'
import { Tracker } from '@/components/analytics/tracker'
import './globals.css'
import './features.css'
import './account.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', preload: false })

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} — Movies, Music, Sport & Entertainment`, template: '%s — Afterhours' },
  description: site.description,
  keywords: site.keywords,
  applicationName: site.name,
  appleWebApp: { capable: true, title: site.name, statusBarStyle: 'black-translucent' },
  alternates: { types: { 'application/rss+xml': [{ url: '/feed.xml', title: `${site.name} RSS feed` }] } },
  openGraph: {
    type: 'website',
    url: '/',
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    siteName: site.name,
    locale: 'en_US',
  },
  twitter: { card: 'summary_large_image', title: `${site.name} — ${site.tagline}`, description: site.description },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#f7f7f5' }, { media: '(prefers-color-scheme: dark)', color: '#0f0f11' }],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} bg-background`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans antialiased">
        {children}
        <Tracker />
        {process.env.NODE_ENV === 'production' && <><Analytics /><SpeedInsights /></>}
      </body>
    </html>
  )
}
