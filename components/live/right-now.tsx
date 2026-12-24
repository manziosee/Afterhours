import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { getArtNews, getDailyArtworks } from '@/lib/live/art'
import { getMovieNews, getTrendingMovies } from '@/lib/live/movies'
import { getTopSongs } from '@/lib/live/music'
import { getAllScoreboards, LEAGUE_ORDER } from '@/lib/live/sports'
import { HubHeading, NewsGrid } from './blocks'
import { GameCard } from './scoreboard'
import { MyTeams } from '@/components/sport/my-teams'

/** Home page "Right now" block: real scores, charts, films and art for today. */
export async function RightNow() {
  const [boards, songs, movies, works, movieNews, artNews] = await Promise.all([
    getAllScoreboards(), getTopSongs(5), getTrendingMovies(5), getDailyArtworks(1), getMovieNews(2), getArtNews(1),
  ])

  const games = LEAGUE_ORDER.flatMap((key) => boards[key] ?? [])
  const featured = [
    ...games.filter((game) => game.state === 'in'),
    ...games.filter((game) => game.state === 'pre').sort((a, b) => a.date.localeCompare(b.date)),
    ...games.filter((game) => game.state === 'post').sort((a, b) => b.date.localeCompare(a.date)),
  ].slice(0, 8)
  const art = works[0]
  const topMovie = movies[0]

  return (
    <section className="right-now section-wrap" id="right-now" aria-labelledby="right-now-title">
      <HubHeading kicker="UPDATED THROUGHOUT THE DAY" title="Right" emphasis="now" note="Live scores, today's charts and the stories everyone's talking about." />
      <MyTeams initial={boards} hideWhenEmpty />
      {featured.length > 0 && (
        <div className="now-scores">
          <div className="now-scores-rail">{featured.map((game) => <GameCard key={`${game.league}-${game.id}`} game={game} showLeague />)}</div>
          <Link prefetch={false} href="/category/sport#scores" className="now-more">ALL SCORES <ArrowUpRight size={14} /></Link>
        </div>
      )}
      <div className="now-grid">
        <Link prefetch={false} href="/category/music" className="now-panel now-music">
          <span className="section-kicker">MOST PLAYED TODAY</span>
          <ol>{songs.items.map((song) => <li key={song.id}><span className="font-mono">{song.rank}</span><img src={song.artwork} alt="" width={40} height={40} loading="lazy" /><span><strong>{song.title}</strong><small>{song.artist}</small></span></li>)}</ol>
          <span className="now-link">FULL CHARTS <ArrowUpRight size={14} /></span>
        </Link>
        {topMovie && (
          <Link prefetch={false} href="/category/movies" className="now-panel now-movie">
            <img src={topMovie.poster} alt="" loading="lazy" />
            <div><span className="section-kicker">#1 TRENDING MOVIE</span><h3>{topMovie.title}</h3><p>{movies.slice(1, 4).map((movie) => movie.title).join(' · ')}</p><span className="now-link">WHAT TO WATCH <ArrowUpRight size={14} /></span></div>
          </Link>
        )}
        {art && (
          <Link prefetch={false} href="/category/art" className="now-panel now-art">
            <img src={art.image} alt={`${art.title} by ${art.artist}`} loading="lazy" />
            <div><span className="section-kicker">ARTWORK OF THE DAY</span><h3>{art.title}</h3><p>{art.artist}{art.date ? `, ${art.date}` : ''}</p><span className="now-link">TODAY&apos;S GALLERY <ArrowUpRight size={14} /></span></div>
          </Link>
        )}
      </div>
      <div className="now-news"><span className="section-kicker">IN THE NEWS</span><NewsGrid items={[...movieNews, ...artNews]} compact /></div>
    </section>
  )
}
