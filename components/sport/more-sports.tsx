import { ArrowUpRight } from 'lucide-react'
import type { FightCard, RaceWeekend, TennisEvent } from '@/lib/live/events'
import { When } from '@/components/live/when'

function StateBadge({ state, date }: { state: string; date: string }) {
  if (state === 'in') return <span className="live-badge"><i />LIVE</span>
  if (state === 'post') return <span className="final-badge">COMPLETED</span>
  return <span className="pre-badge"><When iso={date} mode="kickoff" /></span>
}

export function FormulaOneCard({ race }: { race: RaceWeekend }) {
  return (
    <article className="event-card event-f1">
      <div className="event-head"><span className="event-sport">🏎 FORMULA 1</span><StateBadge state={race.state} date={race.date} /></div>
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
        {rest.slice(0, 5).map((fight, index) => (
          <li key={index}>
            <span className={fight.red.winner ? 'is-winner' : ''}>{fight.red.headshot && <img src={fight.red.headshot} alt="" width={28} height={28} loading="lazy" />}{fight.red.name}</span>
            <small>vs</small>
            <span className={fight.blue.winner ? 'is-winner' : ''}>{fight.blue.name}{fight.blue.headshot && <img src={fight.blue.headshot} alt="" width={28} height={28} loading="lazy" />}</span>
          </li>
        ))}
      </ul>
      {card.link && <a className="event-link" href={card.link} target="_blank" rel="noopener noreferrer">Full card <ArrowUpRight size={13} /></a>}
    </article>
  )
}

export function TennisCard({ event }: { event: TennisEvent }) {
  return (
    <article className="event-card event-tennis">
      <div className="event-head"><span className="event-sport">🎾 {event.tour}</span><StateBadge state={event.state} date={event.date} /></div>
      <h3>{event.name}</h3>
      <p className="event-place">{event.venue}</p>
      {event.results.length > 0 ? <ul className="tennis-results">{event.results.map((result) => <li key={result}>{result}</li>)}</ul> : <p className="live-empty">Draw and order of play coming soon.</p>}
      {event.link && <a className="event-link" href={event.link} target="_blank" rel="noopener noreferrer">All results <ArrowUpRight size={13} /></a>}
    </article>
  )
}
