import { ArrowUpRight } from 'lucide-react'
import type { Artwork } from '@/lib/live/art'
import type { NewsItem } from '@/lib/live/fetch'
import type { Movie } from '@/lib/live/movies'
import type { ChartItem } from '@/lib/live/music'
import type { StandingRow } from '@/lib/live/sports'
import { When } from './when'
import { PreviewButton } from '@/components/music/preview-button'

export function HubHeading({ kicker, title, emphasis, note }: { kicker: string; title: string; emphasis: string; note?: string }) {
  return (
    <div className="hub-heading">
      <div><span className="section-kicker"><i className="pulse-dot" />{kicker}</span><h2>{title} <em>{emphasis}</em></h2></div>
      {note && <p>{note}</p>}
    </div>
  )
}

export function NewsGrid({ items, compact = false }: { items: NewsItem[]; compact?: boolean }) {
  if (!items.length) return <p className="live-empty">Headlines are loading from our sources — refresh in a minute.</p>
  return (
    <div className={compact ? 'news-list' : 'news-grid'}>
      {items.map((item, index) => (
        <a key={item.link} href={item.link} target="_blank" rel="noopener noreferrer" className={`news-card ${!compact && index === 0 ? 'is-lead' : ''}`}>
          {!compact && item.image && <span className="news-image"><img src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer" /></span>}
          <span className="news-meta">{item.source} · <When iso={item.date} /></span>
          <h3>{item.title}</h3>
          {!compact && item.summary && <p>{item.summary}</p>}
          <span className="news-arrow"><ArrowUpRight size={15} /></span>
        </a>
      ))}
    </div>
  )
}

export function PosterRail({ movies, label }: { movies: Movie[]; label: (movie: Movie, index: number) => string }) {
  if (!movies.length) return <p className="live-empty">The chart is refreshing — check back shortly.</p>
  return (
    <div className="poster-rail">
      {movies.map((movie, index) => (
        <a key={movie.id} href={movie.href ?? movie.link} {...(movie.href ? {} : { target: '_blank', rel: 'noopener noreferrer' })} className="poster-card">
          <span className="poster-image"><img src={movie.poster} alt={`${movie.title} poster`} loading="lazy" /><b>{label(movie, index)}</b></span>
          <h3>{movie.title}</h3>
          <span>{[movie.genre, movie.release].filter(Boolean).join(' · ')}{movie.rating ? ` · ★ ${movie.rating}` : ''}</span>
        </a>
      ))}
    </div>
  )
}

export function ChartList({ items, title }: { items: ChartItem[]; title: string }) {
  const hasPreviews = items.some((item) => item.preview)
  return (
    <div className="chart-block">
      <h3 className="chart-title">{title}{hasPreviews && <small>▶ tap to preview</small>}</h3>
      {items.length ? (
        <ol className="chart-list">
          {items.map((item) => (
            <li key={item.id} className={hasPreviews ? 'has-preview' : ''}>
              {hasPreviews && <PreviewButton src={item.preview} label={`${item.title} by ${item.artist}`} />}
              <a href={item.href ?? item.link} {...(item.href ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>
                <span className="chart-rank font-mono">{item.rank.toString().padStart(2, '0')}</span>
                <img src={item.artwork} alt="" width={52} height={52} loading="lazy" />
                <span className="chart-text"><strong>{item.title}</strong><span>{item.artist}{item.genre ? ` · ${item.genre}` : ''}</span></span>
                <ArrowUpRight size={15} />
              </a>
            </li>
          ))}
        </ol>
      ) : <p className="live-empty">This chart couldn’t be loaded from Apple Music or iTunes right now. It will be back within a few minutes.</p>}
    </div>
  )
}

export function ArtGallery({ works }: { works: Artwork[] }) {
  if (!works.length) return <p className="live-empty">Today&apos;s gallery is being hung — check back shortly.</p>
  return (
    <div className="art-gallery">
      {works.map((work, index) => (
        <a key={work.id} href={work.link} target="_blank" rel="noopener noreferrer" className={`art-card ${index === 0 ? 'is-feature' : ''}`}>
          <span className="art-frame"><img src={work.image} alt={`${work.title} by ${work.artist}`} loading="lazy" /></span>
          <span className="art-caption"><strong>{work.title}</strong><span>{work.artist}{work.date ? `, ${work.date}` : ''}</span></span>
        </a>
      ))}
    </div>
  )
}

export function LeagueTable({ season, rows }: { season: string; rows: StandingRow[] }) {
  if (!rows.length) return null
  return (
    <div className="league-table">
      <h3 className="chart-title">{season || 'Premier League'} — table</h3>
      <table>
        <thead><tr><th>#</th><th>Club</th><th>P</th><th>GD</th><th>Pts</th></tr></thead>
        <tbody>
          {rows.slice(0, 10).map((row) => (
            <tr key={row.abbr} className={row.rank <= 4 ? 'is-top' : ''}>
              <td className="font-mono">{row.rank}</td>
              <td><span className="table-team">{row.logo && <img src={row.logo} alt="" width={20} height={20} loading="lazy" />}{row.team}</span></td>
              <td>{row.played}</td><td>{row.diff}</td><td><strong>{row.points}</strong></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
