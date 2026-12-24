import { ArrowUpRight } from 'lucide-react'
import type { FightCard, Freshness, RaceWeekend, TennisEvent } from '@/lib/live/events'
import type { NewsItem } from '@/lib/live/fetch'
import { Countdown } from '@/components/sport/countdown'
import type { GolfEvent, Side, WorldSport } from '@/lib/live/world-sports'
import { When } from '@/components/live/when'

function StateBadge({ state, date, fresh }: { state: string; date: string; fresh?: Freshness }) {
  if (state === 'in') return <span className="live-badge"><i />LIVE</span>
  if (fresh?.stale) return <span className="pre-badge">{fresh.next && Date.parse(fresh.next.date) - Date.now() < 14 * 86_400_000 ? 'NEXT UP' : 'OFF-SEASON'}</span>
  if (state === 'post') return <span className="final-badge">COMPLETED</span>
  return <span className="pre-badge"><When iso={date} mode="kickoff" /></span>
}

/** Today's headlines for the sport: they change every day, even between events. */
function TodayNews({ items, title = 'TODAY' }: { items: NewsItem[]; title?: string }) {
  if (!items.length) return null
  return (
    <div className="event-today">
      <span className="event-today-label">{title}</span>
      <ul>
        {items.map((item) => (
          <li key={item.link}><a href={item.link} target="_blank" rel="noopener noreferrer"><strong>{item.title}</strong><small>{item.source} · <When iso={item.date} /></small></a></li>
        ))}
      </ul>
    </div>
  )
}

/** Shown instead of days-old results: what comes next, a countdown, and who won last time. */
function NextUp({ fresh, last, lastName }: { fresh: Freshness; last?: string; lastName: string }) {
  return (
    <div className="event-next">
      {fresh.next ? (
        <>
          <span className="event-today-label">COMING UP</span>
          <h3>{fresh.next.name}</h3>
          <p className="event-place">{fresh.next.place ? <>{fresh.next.place} · </> : null}<When iso={fresh.next.date} mode="kickoff" /></p>
          <Countdown iso={fresh.next.date} />
        </>
      ) : <span className="event-today-label">BETWEEN EVENTS</span>}
      <p className="event-last"><span>Last:</span> {lastName}{last ? <> — <b>{last}</b></> : null}</p>
    </div>
  )
}

export function FormulaOneCard({ race }: { race: RaceWeekend }) {
  return (
    <article className="event-card event-f1">
      <div className="event-head"><span className="event-sport">🏎 FORMULA 1</span><StateBadge state={race.state} date={race.date} fresh={race} /></div>
      {race.stale ? <NextUp fresh={race} lastName={race.name} last={race.results[0] ? `won by ${race.results[0].name}` : undefined} /> : <>
      <h3>{race.name}</h3>
      <p className="event-place">{[race.circuit, race.place].filter(Boolean).join(' · ')}</p>
      {race.results.length > 0 ? (
        <ol className="event-results">
          {race.results.map((driver) => (
            <li key={driver.name} className={driver.position <= 3 ? `podium-${driver.position}` : ''}>
              <span className="font-mono">P{driver.position}</span>
              {driver.flag && <img src={driver.flag} alt="" width={20} height={14} loading="lazy" />}
              <strong>{driver.name}</strong>
              {driver.team && <small>{driver.team}</small>}
            </li>
          ))}
        </ol>
      ) : (
        <ul className="event-sessions">{race.sessions.map((session) => <li key={session.name}><b>{session.name}</b><When iso={session.date} mode="kickoff" /></li>)}</ul>
      )}
      </>}
      <TodayNews items={race.today} title="TODAY IN F1" />
      {race.link && <a className="event-link" href={race.link} target="_blank" rel="noopener noreferrer">Full classification <ArrowUpRight size={13} /></a>}
    </article>
  )
}

export function UfcCard({ card }: { card: FightCard }) {
  const [main, ...rest] = card.fights
  return (
    <article className="event-card event-ufc">
      <div className="event-head"><span className="event-sport">🥊 UFC</span><StateBadge state={card.state} date={card.date} /></div>
      <h3>{card.name}</h3>
      {card.state === 'pre' && <Countdown iso={card.date} />}
      <p className="event-place">{card.venue}</p>
      {main && (
        <div className="main-event">
          {[main.red, main.blue].map((fighter, index) => (
            <div key={index} className={`fighter ${fighter.winner ? 'is-winner' : ''}`}>
              {fighter.headshot ? <img src={fighter.headshot} alt="" width={72} height={72} loading="lazy" /> : <span className="fighter-dot" />}
              <strong>{fighter.name}</strong>
              <small>{fighter.record}</small>
            </div>
          ))}
          <span className="main-vs">{main.division || 'MAIN EVENT'}</span>
        </div>
      )}
      <ul className="fight-list">
        {rest.slice(0, card.today.length ? 3 : 5).map((fight, index) => (
          <li key={index}>
            <span className={fight.red.winner ? 'is-winner' : ''}>{fight.red.headshot && <img src={fight.red.headshot} alt="" width={28} height={28} loading="lazy" />}{fight.red.name}</span>
            <small>vs</small>
            <span className={fight.blue.winner ? 'is-winner' : ''}>{fight.blue.name}{fight.blue.headshot && <img src={fight.blue.headshot} alt="" width={28} height={28} loading="lazy" />}</span>
          </li>
        ))}
      </ul>
      <TodayNews items={card.today} title="TODAY IN MMA" />
      {card.link && <a className="event-link" href={card.link} target="_blank" rel="noopener noreferrer">Full card <ArrowUpRight size={13} /></a>}
    </article>
  )
}

export function TennisCard({ event }: { event: TennisEvent }) {
  return (
    <article className="event-card event-tennis">
      <div className="event-head"><span className="event-sport">🎾 {event.tour}</span><StateBadge state={event.state} date={event.date} fresh={event} /></div>
      {event.stale ? <NextUp fresh={event} lastName={event.name} last={event.results[0]?.replace(/ bt .*/, '').replace(/^\(\d+\)\s*/, '') ? `won by ${event.results[0].replace(/ bt .*/, '').replace(/^\(\d+\)\s*/, '')}` : undefined} /> : <>
      <h3>{event.name}</h3>
      <p className="event-place">{event.venue}</p>
      {event.results.length > 0 ? <ul className="tennis-results">{event.results.map((result) => <li key={result}>{result}</li>)}</ul> : <p className="live-empty">Draw and order of play coming soon.</p>}
      </>}
      <TodayNews items={event.today} title={`TODAY IN ${event.tour}`} />
      {event.link && <a className="event-link" href={event.link} target="_blank" rel="noopener noreferrer">All results <ArrowUpRight size={13} /></a>}
    </article>
  )
}

export function GolfCard({ event }: { event: GolfEvent }) {
  return (
    <article className="event-card event-golf">
      <div className="event-head"><span className="event-sport">⛳ {event.tour}</span><StateBadge state={event.state} date={event.date} fresh={event} /></div>
      {event.stale ? <NextUp fresh={event} lastName={event.name} last={event.leaders[0] ? `won by ${event.leaders[0].name} (${event.leaders[0].score})` : undefined} /> : <>
      <h3>{event.name}</h3>
      {event.detail && event.state !== 'pre' && <p className="event-place">{event.detail}</p>}
      {event.state === 'pre' && <Countdown iso={event.date} />}
      {event.leaders.length > 0 ? (
        <ol className="event-results">
          {event.leaders.map((player) => (
            <li key={player.name} className={player.position <= 3 ? `podium-${player.position}` : ''}>
              <span className="font-mono">{player.position}</span>
              {player.flag && <img src={player.flag} alt="" width={20} height={14} loading="lazy" />}
              <strong>{player.name}</strong>
              <small className="font-mono golf-score">{player.score}</small>
            </li>
          ))}
        </ol>
      ) : event.state === 'pre' ? null : <p className="live-empty">The field tees off soon.</p>}
      </>}
      <TodayNews items={event.today} title="TODAY IN GOLF" />
      {event.link && <a className="event-link" href={event.link} target="_blank" rel="noopener noreferrer">Full leaderboard <ArrowUpRight size={13} /></a>}
    </article>
  )
}

function Team({ side }: { side: Side }) {
  return (
    <span className={`wm-team ${side.winner ? 'is-winner' : ''}`}>
      {side.logo ? <img src={side.logo} alt="" width={22} height={22} loading="lazy" /> : <i className="wm-dot">{side.name.slice(0, 1)}</i>}
      <b>{side.name}</b>
      {side.score && <em className="font-mono">{side.score}</em>}
    </span>
  )
}

export function WorldSportCard({ sport }: { sport: WorldSport }) {
  const live = sport.matches.some((match) => match.state === 'in')
  return (
    <article className={`event-card world-card world-${sport.key}`}>
      <div className="event-head"><span className="event-sport">{sport.emoji} {sport.sport.toUpperCase()}</span>{live ? <span className="live-badge"><i />LIVE</span> : sport.matches.length ? <span className="final-badge">{sport.matches.length} GAMES</span> : <span className="pre-badge">HEADLINES</span>}</div>
      {sport.matches.length > 0 && (
        <ul className="wm-list">
          {sport.matches.map((match, index) => {
            const body = (
              <>
                <small className="wm-league">{match.league}{match.state === 'in' ? <span className="wm-live">● LIVE</span> : match.state === 'pre' ? <When iso={match.date} mode="kickoff" /> : null}</small>
                <Team side={match.home} />
                <Team side={match.away} />
                {match.status && match.state !== 'pre' && <small className="wm-status">{match.status}</small>}
              </>
            )
            return <li key={index}>{match.link ? <a href={match.link} target="_blank" rel="noopener noreferrer">{body}</a> : body}</li>
          })}
        </ul>
      )}
      {sport.news.length > 0 && (
        <ul className="wm-news">
          {sport.news.slice(0, sport.matches.length ? 2 : 4).map((item) => (
            <li key={item.link}><a href={item.link} target="_blank" rel="noopener noreferrer"><strong>{item.title}</strong><small>{item.source} · <When iso={item.date} /></small></a></li>
          ))}
        </ul>
      )}
      {!sport.matches.length && !sport.news.length && <p className="live-empty">No games today — check back soon.</p>}
    </article>
  )
}
