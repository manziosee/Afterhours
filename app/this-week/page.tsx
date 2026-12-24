import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { ChartList, HubHeading, PosterRail } from '@/components/live/blocks'
import { GameCard } from '@/components/live/scoreboard'
import { PageShell } from '@/components/page-shell'
import { ShareBar } from '@/components/story/share-button'
import { getDailyArtworks } from '@/lib/live/art'
import { getTrendingSearches, getWikipediaToday } from '@/lib/live/culture'
import { getFormulaOne } from '@/lib/live/events'
import { getBoxOffice, getTrendingMovies } from '@/lib/live/movies'
import { getTopSongs } from '@/lib/live/music'
import { getRecentResults } from '@/lib/live/review'
import { absoluteUrl, site } from '@/lib/site'

export const revalidate = 3600

function weekLabel(now = new Date()) {
  const start = new Date(now.getTime() - 6 * 86_400_000)
  const format = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })
  return `${format.format(start)} – ${format.format(now)}, ${now.getUTCFullYear()}`
}

export async function generateMetadata(): Promise<Metadata> {
  const title = `This week in culture — ${weekLabel()}`
  const description = 'The week in one page: the #1 film, the songs everyone is playing, the biggest results, what the internet searched and read, and a painting to end on.'
  return { title, description, alternates: { canonical: '/this-week' }, openGraph: { title: `${title} | ${site.name}`, description, url: '/this-week' } }
}

export default async function ThisWeekPage() {
  const [box, songs, movies, results, trends, wiki, art, f1] = await Promise.all([getBoxOffice(5), getTopSongs(5), getTrendingMovies(10), getRecentResults(8), getTrendingSearches(6), getWikipediaToday(), getDailyArtworks(1), getFormulaOne()])
  const top = box.rows[0]
  const song = songs.items[0]
  const painting = art[0]
  const raceWinner = f1?.state === 'post' && Date.now() - new Date(f1.date).getTime() < 8 * 86_400_000 ? f1.results[0] : undefined
  return (
    <PageShell crumbs={[{ name: 'Home', href: '/' }, { name: 'This week', href: '/this-week' }]}>
      <section className="detail-hero">
        <span className="section-kicker"><i className="pulse-dot" />THE WEEKLY EDIT · {weekLabel().toUpperCase()}</span>
        <h1>This week in <em>culture</em></h1>
        <p>Everything worth knowing from the last seven days, in one page — refreshed every hour.</p>
        <ShareBar url={absoluteUrl('/this-week')} title={`This week in culture — ${weekLabel()}`} />
      </section>

      <section className="section-wrap week-headlines">
        {top && <Link href="/box-office" className="week-tile tile-movies"><span>#1 AT THE BOX OFFICE</span><strong>{top.title}</strong><b>{top.weekend}</b><small>{box.dates}</small></Link>}
        {song && <Link href={song.href ?? '/category/music'} className="week-tile tile-music"><img src={song.artwork} alt="" /><span>#1 SONG IN THE US</span><strong>{song.title}</strong><small>{song.artist}</small></Link>}
        {raceWinner && f1 && <Link prefetch={false} href="/category/sport#more-sports" className="week-tile tile-sport"><span>🏁 {f1.name.toUpperCase()}</span><strong>{raceWinner.name}</strong><small>Race winner</small></Link>}
        {trends[0] && <Link prefetch={false} href="/category/culture" className="week-tile tile-culture"><span>🔥 MOST SEARCHED</span><strong>{trends[0].title}</strong><small>{trends[0].traffic} searches</small></Link>}
      </section>

      {results.length > 0 && (
        <section className="hub section-wrap">
          <HubHeading kicker="SPORT" title="The week's" emphasis="results" note="Latest final scores from the big leagues — tap for the match centre." />
          <div className="game-grid">{results.map((game) => <GameCard key={game.id} game={game} showLeague />)}</div>
        </section>
      )}

      <section className="hub section-wrap">
        <HubHeading kicker="MUSIC & FILM" title="On repeat," emphasis="on screen" />
        <div className="chart-columns">
          <ChartList title="Top 5 songs" items={songs.items} />
          <div className="chart-block">
            <h3 className="chart-title">Box office top 5</h3>
            <ol className="chart-list">{box.rows.map((row) => <li key={row.rank}><a href={row.link} target="_blank" rel="noopener noreferrer"><span className="chart-rank font-mono">{String(row.rank).padStart(2, '0')}</span><span className="chart-text"><strong>{row.title}</strong><span>{row.weekend} · {row.total} total</span></span><ArrowUpRight size={15} /></a></li>)}</ol>
          </div>
        </div>
        <div style={{ marginTop: 34 }}><PosterRail movies={movies} label={(_, index) => `#${index + 1}`} /></div>
      </section>

      {(wiki.mostRead.length > 0 || trends.length > 0) && (
        <section className="hub section-wrap">
          <HubHeading kicker="THE INTERNET" title="Searched &" emphasis="read" />
          <div className="chart-columns">
            <div className="chart-block"><h3 className="chart-title">Trending searches</h3><ol className="chart-list">{trends.map((trend, index) => <li key={trend.title}><a href={trend.link ?? '#'} target="_blank" rel="noopener noreferrer"><span className="chart-rank font-mono">{String(index + 1).padStart(2, '0')}</span>{trend.image && <img src={trend.image} alt="" width={52} height={52} loading="lazy" />}<span className="chart-text"><strong>{trend.title}</strong><span>{trend.traffic} searches</span></span><ArrowUpRight size={15} /></a></li>)}</ol></div>
            <div className="chart-block"><h3 className="chart-title">Most read on Wikipedia</h3><ol className="chart-list">{wiki.mostRead.slice(0, 6).map((article, index) => <li key={article.title}><a href={article.link} target="_blank" rel="noopener noreferrer"><span className="chart-rank font-mono">{String(index + 1).padStart(2, '0')}</span>{article.image && <img src={article.image} alt="" width={52} height={52} loading="lazy" />}<span className="chart-text"><strong>{article.title}</strong><span>{(article.views ?? 0).toLocaleString("en-US")} views</span></span><ArrowUpRight size={15} /></a></li>)}</ol></div>
          </div>
        </section>
      )}

      {painting && (
        <section className="hub section-wrap week-art">
          <a href={painting.link} target="_blank" rel="noopener noreferrer"><img src={painting.image} alt={painting.title} loading="lazy" /></a>
          <div><span className="section-kicker">TO END ON</span><h2>{painting.title}</h2><p>{painting.artist}{painting.date ? `, ${painting.date}` : ''} · {painting.museum}</p><Link prefetch={false} className="pill-button" href="/category/art">Today&apos;s gallery <ArrowUpRight size={14} /></Link></div>
        </section>
      )}
    </PageShell>
  )
}
