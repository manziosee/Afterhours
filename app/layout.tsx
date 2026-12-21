import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { Geist, Geist_Mono } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import { site } from '@/lib/site'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} — Movies, Music, Sport & Entertainment`, template: '%s — Afterhours' },
  description: site.description,
  keywords: site.keywords,
  applicationName: site.name,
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
  colorScheme: 'light',
  themeColor: '#f7f7f5',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} bg-background`}>
      <body className="font-sans antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <><Analytics /><SpeedInsights /></>}
      </body>
    </html>
  )
}
