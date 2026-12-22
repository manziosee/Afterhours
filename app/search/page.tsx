import type { Metadata } from 'next'
import { PageShell } from '@/components/page-shell'
import { SearchBox } from '@/components/search/search-box'

export const metadata: Metadata = {
  title: 'Search',
  description: 'Search anyone or anything: people, teams, films, artists and the latest news from around the web.',
  alternates: { canonical: '/search' },
  robots: { index: false, follow: true },
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  return (
    <PageShell crumbs={[{ name: 'Home', href: '/' }, { name: 'Search', href: '/search' }]}>
      <section className="detail-hero search-hero">
        <h1>Find <em>anything</em></h1>
        <SearchBox initial={q ?? ''} />
      </section>
    </PageShell>
  )
}
