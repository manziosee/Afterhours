import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ChartList, HubHeading } from '@/components/live/blocks'
import { CountrySwitch } from '@/components/music/country-switch'
import { PageShell } from '@/components/page-shell'
import { ShareBar } from '@/components/story/share-button'
import { CHART_COUNTRIES, flagUrl, getTopAlbums, getTopSongs, isChartCountry } from '@/lib/live/music'
import { absoluteUrl, site } from '@/lib/site'

type Props = { params: Promise<{ country: string }> }

export const revalidate = 900
export const dynamicParams = false

export function generateStaticParams() {
  return Object.keys(CHART_COUNTRIES).map((country) => ({ country }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country } = await params
  if (!isChartCountry(country)) return {}
  const { name } = CHART_COUNTRIES[country]
  const songs = await getTopSongs(3, country)
  const title = `Top songs in ${name} today — music chart`
  const description = `The most-played songs and albums in ${name} right now${songs.items[0] ? `, led by “${songs.items[0].title}” by ${songs.items[0].artist}` : ''}. Listen to previews, updated daily.`
  return { title, description, alternates: { canonical: `/charts/${country}` }, openGraph: { title: `${title} | ${site.name}`, description, url: `/charts/${country}` } }
}

export default async function CountryChartPage({ params }: Props) {
  const { country } = await params
  if (!isChartCountry(country)) notFound()
  const { name } = CHART_COUNTRIES[country]
  const [songs, albums] = await Promise.all([getTopSongs(25, country), getTopAlbums(25, country)])
  const updated = songs.updated ? new Intl.DateTimeFormat('en', { dateStyle: 'long' }).format(new Date(songs.updated)) : ''
  return (
    <PageShell active="Music" crumbs={[{ name: 'Home', href: '/' }, { name: 'Music', href: '/category/music' }, { name: 'Charts', href: '/charts' }, { name, href: `/charts/${country}` }]}>
      <section className="detail-hero">
        <span className="section-kicker"><i className="pulse-dot" />{(songs.source ?? 'Music chart').toUpperCase()}{updated ? ` · ${updated.toUpperCase()}` : ''}</span>
        <h1><img src={flagUrl(country)} alt="" width={72} height={54} className="flag flag-big" /> {name} <em>top 25</em></h1>
        <p>{songs.items[0] ? <>“<b>{songs.items[0].title}</b>” by {songs.items[0].artist} is the most-played song in {name} today. </> : null}Tap ▶ to hear a 30-second preview.</p>
        <CountrySwitch active={country} />
        <ShareBar url={absoluteUrl(`/charts/${country}`)} title={`Top songs in ${name} today`} />
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker="MOST PLAYED TODAY" title={`${name}'s`} emphasis="charts" />
        <div className="chart-columns"><ChartList title="Top songs" items={songs.items} />{albums.items.length > 0 && <ChartList title="Top albums" items={albums.items} />}</div>
        <p className="data-credit">Source: {[...new Set([songs.source, albums.source].filter(Boolean))].join(' and ') || 'Apple Music, iTunes and Deezer'} · {name}{songs.source?.includes('Worldwide') ? ` (${name} has no Deezer chart of its own, so this is the worldwide one)` : ''}</p>
      </section>
    </PageShell>
  )
}
