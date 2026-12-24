import { ArrowUpRight } from 'lucide-react'
import type { BoxOfficeRow, MediaRow, Movie } from '@/lib/live/movies'

export function BoxOfficeTable({ title, dates, rows }: { title: string; dates: string; rows: BoxOfficeRow[] }) {
  if (!rows.length) return <p className="live-empty">This weekend&apos;s box office numbers are on their way.</p>
  const top = rows[0]
  return (
    <div className="data-card">
      <div className="data-card-head">
        <div><h3>{title || 'Weekend box office'}</h3><span>{dates} · US & Canada</span></div>
        <div className="box-top"><span>#1 this weekend</span><strong>{top.title}</strong><b>{top.weekend}</b></div>
      </div>
      <div className="standings-scroll">
        <table className="standings-table data-table">
          <thead><tr><th className="col-rank">#</th><th className="col-team">Film</th><th>Weekend</th><th>Change</th><th>Theaters</th><th>Avg</th><th>Total</th><th>Wks</th><th className="col-left">Studio</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.rank} className={row.lastWeek === '-' ? 'is-new' : ''}>
                <td className="col-rank font-mono">{row.rank}</td>
                <td className="col-team"><a href={row.link} target="_blank" rel="noopener noreferrer" className="table-link">{row.title}{row.lastWeek === '-' && <em className="new-pill">NEW</em>}</a></td>
                <td className="col-strong">{row.weekend}</td>
                <td className={row.change.startsWith('-') ? 'is-down' : row.change.startsWith('+') ? 'is-up' : ''}>{row.change}</td>
                <td>{row.theaters}</td>
                <td>{row.average}</td>
                <td>{row.total}</td>
                <td>{row.weeks}</td>
                <td className="col-left col-muted">{row.studio}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="data-credit">Source: Box Office Mojo · Weekend estimates, updated every Sunday & Monday</p>
    </div>
  )
}

/** Ranked chart table with artwork — used for music videos, TV shows, podcasts and films. */
export function MediaTable({ title, note, rows, credit, square = true }: { title: string; note?: string; rows: MediaRow[]; credit: string; square?: boolean }) {
  return (
    <div className="data-card">
      <div className="data-card-head"><div><h3>{title}</h3>{note && <span>{note}</span>}</div></div>
      {rows.length ? (
        <ol className="media-table">
          {rows.map((row) => (
            <li key={row.id}>
              <a href={row.href ?? row.link} {...(row.href ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>
                <span className="chart-rank font-mono">{String(row.rank).padStart(2, '0')}</span>
                <img src={row.image} alt="" width={square ? 48 : 36} height={48} loading="lazy" className={square ? '' : 'is-poster'} />
                <span className="chart-text"><strong>{row.title}</strong><span>{row.subtitle}</span></span>
                {row.genre && <span className="media-genre">{row.genre}</span>}
                <ArrowUpRight size={15} />
              </a>
            </li>
          ))}
        </ol>
      ) : <p className="live-empty">This chart couldn’t be loaded right now. It will be back within a few minutes.</p>}
      <p className="data-credit">{credit}</p>
    </div>
  )
}

export function moviesToRows(movies: Movie[]): MediaRow[] {
  return movies.map((movie, index) => ({ rank: index + 1, id: movie.id, title: movie.title, subtitle: movie.release ?? '', image: movie.poster.replace('400x600bb', '120x180bb'), link: movie.link, genre: movie.genre, href: movie.href }))
}
