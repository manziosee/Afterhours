import type { Metadata } from 'next'
import { HomePage } from '@/components/home/home-page'
import { RightNow } from '@/components/live/right-now'
import { getStorySummaries } from '@/lib/stories'
import { background } from '@/lib/server/log'
import { ensureDailyStory } from '@/lib/server/daily-story'
import { absoluteUrl, CATEGORIES, categoryHref, site } from '@/lib/site'

export const revalidate = 300

export const metadata: Metadata = {
  alternates: { canonical: '/', types: { 'application/rss+xml': [{ url: '/feed.xml', title: `${site.name} RSS feed` }] } },
}

export default async function Home() {
  const stories = await getStorySummaries()
  // Publishes today's briefing the first time the home page is rebuilt each day (the nightly job does it too).
  background(() => ensureDailyStory())

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: site.name,
      url: site.url,
      description: site.description,
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${site.url}/search?q={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: site.name,
      url: site.url,
      logo: absoluteUrl('/icon.svg'),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      itemListElement: CATEGORIES.map((category, index) => ({
        '@type': 'SiteNavigationElement',
        position: index + 1,
        name: category,
        url: absoluteUrl(categoryHref(category)),
      })),
    },
  ]

  return (
    <>
      <HomePage stories={stories} rightNow={<RightNow />} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
    </>
  )
}
