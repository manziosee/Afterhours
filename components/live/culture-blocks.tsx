import { ArrowUpRight, Flame, Users } from 'lucide-react'
import type { Game, HistoryEvent, Trend, WikiCard } from '@/lib/live/culture'

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })

export function PictureOfTheDay({ picture }: { picture: { title: string; description: string; image: string; artist: string; link: string } | null }) {
  if (!picture) return null
  return (
    <a href={picture.link} target="_blank" rel="noopener noreferrer" className="potd">
      <img src={picture.image} alt={picture.description || picture.title} loading="lazy" />
      <div className="potd-caption">
        <span className="section-kicker">PICTURE OF THE DAY · WIKIMEDIA COMMONS</span>
        <h3>{picture.title}</h3>
        {picture.description && <p>{picture.description}</p>}
        {picture.artist && <small>Photo: {picture.artist}</small>}
      </div>
    </a>
  )
}

export function HistoryList({ title, events, emptyText }: { title: string; events: HistoryEvent[]; emptyText: string }) {
  return (
    <div className="data-card history-card">
      <div className="data-card-head"><div><h3>{title}</h3></div></div>
      {events.length ? (
        <ol className="history-list">
          {events.map((event) => {
            const content = (
              <>
                <span className="history-year font-mono">{event.year}</span>
                <span className="history-text">{event.text}</span>
                {event.image && <img src={event.image} alt="" width={52} height={52} loading="lazy" />}
              </>
            )
            return <li key={`${event.year}-${event.text.slice(0, 20)}`}>{event.link ? <a href={event.link} target="_blank" rel="noopener noreferrer">{content}</a> : <div>{content}</div>}</li>
          })}
        </ol>
      ) : <p className="live-empty">{emptyText}</p>}
      <p className="data-credit">Source: Wikipedia</p>
    </div>
  )
}

export function MostReadTable({ articles, date }: { articles: WikiCard[]; date: string }) {
  if (!articles.length) return <p className="live-empty">Today&apos;s reading list is on its way.</p>
  const max = Math.max(...articles.map((article) => article.views ?? 0), 1)
  return (
    <div className="data-card">
      <div className="data-card-head"><div><h3>Most read on Wikipedia</h3><span>{date ? `${new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`))} · ` : ''}English Wikipedia, all devices</span></div></div>
      <ol className="media-table read-table">
        {articles.map((article, index) => (
          <li key={article.title}>
            <a href={article.link} target="_blank" rel="noopener noreferrer">
              <span className="chart-rank font-mono">{String(index + 1).padStart(2, '0')}</span>
              {article.image ? <img src={article.image} alt="" width={48} height={48} loading="lazy" /> : <span className="read-placeholder">{article.title.slice(0, 1)}</span>}
              <span className="chart-text"><strong>{article.title}</strong><span>{article.description ?? ''}</span></span>
              <span className="read-views"><span className="read-bar"><i style={{ width: `${Math.round(((article.views ?? 0) / max) * 100)}%` }} /></span>{compact.format(article.views ?? 0)} views</span>
            </a>
          </li>
        ))}
      </ol>
      <p className="data-credit">Source: Wikimedia pageviews · updated daily</p>
    </div>
  )
}

export function TrendingSearches({ trends }: { trends: Trend[] }) {
  if (!trends.length) return <p className="live-empty">Trending searches are loading.</p>
  return (
    <div className="trend-grid">
      {trends.map((trend, index) => (
        <a key={trend.title} href={trend.link} target="_blank" rel="noopener noreferrer" className={`trend-card ${index < 3 ? 'is-hot' : ''}`}>
          {trend.image && <img src={trend.image} alt="" loading="lazy" />}
          <span className="trend-body">
            <span className="trend-top"><span className="font-mono">#{index + 1}</span>{trend.traffic && <b><Flame size={12} /> {trend.traffic} searches</b>}</span>
            <strong>{trend.title}</strong>
            {trend.headline && <small>{trend.headline}{trend.source ? ` — ${trend.source}` : ''}</small>}
          </span>
        </a>
      ))}
    </div>
  )
}

export function GamesTable({ games }: { games: Game[] }) {
  return (
    <div className="data-card">
      <div className="data-card-head"><div><h3>Most played on Steam</h3><span>Ranked by today&apos;s peak concurrent players</span></div></div>
      {games.length ? (
        <ol className="games-list">
          {games.map((game) => {
            const move = game.lastWeek ? game.lastWeek - game.rank : 0
            return (
              <li key={game.appid}>
                <a href={game.link} target="_blank" rel="noopener noreferrer">
                  <span className="chart-rank font-mono">{String(game.rank).padStart(2, '0')}</span>
                  <img src={game.image} alt="" width={120} height={56} loading="lazy" />
                  <span className="chart-text"><strong>{game.name}</strong><span className={move > 0 ? 'is-up' : move < 0 ? 'is-down' : ''}>{move > 0 ? `▲ ${move} this week` : move < 0 ? `▼ ${-move} this week` : 'Same as last week'}</span></span>
                  <span className="game-peak"><Users size={13} /> {compact.format(game.peak)}</span>
                  <ArrowUpRight size={15} />
                </a>
              </li>
            )
          })}
        </ol>
      ) : <p className="live-empty">Player counts are loading.</p>}
      <p className="data-credit">Source: Steam Charts</p>
    </div>
  )
}

export function WikiNews({ items }: { items: Array<{ text: string; image?: string; link: string }> }) {
  if (!items.length) return null
  return (
    <ul className="wiki-news">
      {items.map((item) => (
        <li key={item.text}><a href={item.link} target="_blank" rel="noopener noreferrer">{item.image && <img src={item.image} alt="" width={64} height={64} loading="lazy" />}<span>{item.text}</span><ArrowUpRight size={15} /></a></li>
      ))}
    </ul>
  )
}
