import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AutoRefresh } from '@/components/live/auto-refresh'
import { HubHeading, NewsGrid } from '@/components/live/blocks'
import { When } from '@/components/live/when'
import { JsonLd, PageShell } from '@/components/page-shell'
import { ShareBar } from '@/components/story/share-button'
import { isLeague, LEAGUES, leagueHref, matchHref, teamHref } from '@/lib/live/leagues'
import { getMatch, type MatchDetail, type MatchSide } from '@/lib/live/match'
import { absoluteUrl, site } from '@/lib/site'

type Props = { params: Promise<{ league: string; id: string }> }

export const revalidate = 60

function headline(match: MatchDetail) {
  if (match.state === 'pre') return `${match.away.name} vs ${match.home.name}`
  return `${match.home.name} ${match.home.score}–${match.away.score} ${match.away.name}`
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { league, id } = await params
  if (!isLeague(league)) return {}
  const match = await getMatch(league, id)
  if (!match) return {}
  const title = `${headline(match)} — ${match.state === 'post' ? 'result' : match.state === 'in' ? 'live score' : 'preview'}`
  const description = `${LEAGUES[league].label}: ${headline(match)}. ${match.state === 'pre' ? 'Kick-off time, venue and team news' : 'Live score, timeline, stats and lineups'}${match.venue ? ` from ${match.venue}` : ''}.`
  return { title, description, alternates: { canonical: matchHref(league, id) }, openGraph: { title: `${title} | ${site.name}`, description, url: matchHref(league, id) }, twitter: { card: 'summary_large_image', title, description } }
}

function SideBlock({ side, league, align }: { side: MatchSide; league: MatchDetail['league']; align: 'home' | 'away' }) {
  const content = (
    <>
      {side.logo ? <img src={side.logo} alt="" width={96} height={96} /> : <span className="logo-fallback big">{side.abbr}</span>}
      <strong>{side.name}</strong>
      {side.record && <small>{side.record}</small>}
    </>
  )
  return side.id ? <Link href={teamHref(league, side.id, side.name)} className={`match-side side-${align}`}>{content}</Link> : <div className={`match-side side-${align}`}>{content}</div>
}

const ICON: Record<string, string> = { goal: '⚽', yellow: '🟨', red: '🟥', sub: '🔁', score: '●' }

export default async function MatchPage({ params }: Props) {
  const { league, id } = await params
  if (!isLeague(league)) notFound()
  const match = await getMatch(league, id)
  if (!match) notFound()
  const config = LEAGUES[league]
  const url = absoluteUrl(matchHref(league, id))
  const showScore = match.state !== 'pre'

  return (
    <PageShell active="Sport" crumbs={[{ name: 'Home', href: '/' }, { name: 'Sport', href: '/category/sport' }, { name: config.label, href: leagueHref(league) }, { name: `${match.away.short} v ${match.home.short}`, href: matchHref(league, id) }]}>
      <AutoRefresh enabled={match.state === 'in'} startsAt={match.state === 'pre' ? match.date : undefined} />
      <section className="match-hero" style={{ '--home': match.home.color ? `#${match.home.color}` : '#333', '--away': match.away.color ? `#${match.away.color}` : '#555' } as React.CSSProperties}>
        <div className="match-meta">
          <span>{config.label}</span>
          {match.state === 'in' ? <span className="live-badge"><i />LIVE · {match.status}</span> : match.state === 'post' ? <span className="final-badge">{match.status}</span> : <span className="pre-badge"><When iso={match.date} mode="kickoff" /></span>}
        </div>
        <div className="match-board">
          <SideBlock side={match.away} league={league} align="away" />
          <div className="match-score">
            {showScore ? <><b className={match.away.winner ? 'is-winner' : ''}>{match.away.score}</b><span>–</span><b className={match.home.winner ? 'is-winner' : ''}>{match.home.score}</b></> : <span className="match-vs">VS</span>}
          </div>
          <SideBlock side={match.home} league={league} align="home" />
        </div>
        <p className="match-venue">{[match.venue, match.city].filter(Boolean).join(' · ')}{match.attendance ? ` · Attendance ${match.attendance.toLocaleString('en-US')}` : ''}</p>
        {match.home.linescores.length > 1 && (
          <div className="linescore">
            <table>
              <thead><tr><th />{match.home.linescores.map((_, index) => <th key={index}>{index + 1}</th>)}<th>T</th></tr></thead>
              <tbody>
                {[match.away, match.home].map((side) => <tr key={side.abbr}><td>{side.abbr}</td>{side.linescores.map((value, index) => <td key={index}>{value}</td>)}<td><b>{side.score}</b></td></tr>)}
              </tbody>
            </table>
          </div>
        )}
        <div className="match-share"><ShareBar url={url} title={`${headline(match)} | ${config.label}`} /></div>
      </section>

      {match.recap && (
        <section className="section-wrap match-recap">
          <span className="section-kicker">MATCH REPORT</span>
          <h2>{match.recap.headline}</h2>
          {match.recap.description && <p>{match.recap.description}</p>}
        </section>
      )}

      {showScore && (match.events.length > 0 || match.stats.length > 0) && (
        <section className="hub section-wrap">
          <div className="match-columns">
            {match.events.length > 0 && (
              <div className="data-card">
                <div className="data-card-head"><div><h3>Timeline</h3><span>Goals, cards and changes</span></div></div>
                <ol className="timeline">
                  {match.events.map((event, index) => (
                    <li key={index} className={`tl-${event.side ?? 'none'} tl-${event.kind}`}>
                      <span className="tl-clock font-mono">{event.clock}</span>
                      <span className="tl-icon" aria-hidden="true">{ICON[event.kind] ?? '•'}</span>
                      <span className="tl-text">{event.text}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {match.stats.length > 0 && (
              <div className="data-card">
                <div className="data-card-head"><div><h3>Team stats</h3><span>{match.away.abbr} vs {match.home.abbr}</span></div></div>
                <ul className="stat-bars">
                  {match.stats.map((stat) => {
                    const a = parseFloat(stat.away) || 0
                    const h = parseFloat(stat.home) || 0
                    const share = a + h > 0 ? (a / (a + h)) * 100 : 50
                    return (
                      <li key={stat.label}>
                        <div className="stat-row"><b>{stat.away}</b><span>{stat.label}</span><b>{stat.home}</b></div>
                        <div className="stat-bar"><i style={{ width: `${share}%` }} /></div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {match.leaders.length > 0 && (
        <section className="hub section-wrap">
          <HubHeading kicker={showScore ? 'TOP PERFORMERS' : 'PLAYERS TO WATCH'} title={showScore ? 'Game' : 'Season'} emphasis="leaders" />
          {!showScore && <p className="live-empty">Season averages per game, from ESPN. These switch to this game’s leaders once it starts.</p>}
          <div className="leaders-grid">
            {match.leaders.map((row) => (
              <div key={row.category} className="leader-card">
                <span className="leader-category">{row.category}</span>
                {[row.away, row.home].map((leader, index) => leader && (
                  <div key={index} className="leader-row">
                    {leader.headshot ? <img src={leader.headshot} alt="" width={44} height={44} loading="lazy" /> : <span className="leader-dot" />}
                    <span><strong>{leader.name}</strong><small>{index === 0 ? match.away.abbr : match.home.abbr}</small></span>
                    <b>{leader.value}</b>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      {match.lineups.length > 0 && (
        <section className="hub section-wrap">
          <HubHeading kicker="LINEUPS" title="Who's" emphasis="playing" />
          <div className="lineups">
            {match.lineups.map((lineup) => (
              <div key={lineup.side} className="data-card">
                <div className="data-card-head"><div><h3>{lineup.team}</h3><span>{lineup.formation ? `Formation ${lineup.formation}` : lineup.side === 'home' ? 'Home' : 'Away'}</span></div></div>
                <ol className="lineup-list">
                  {(lineup.starters.length ? lineup.starters : lineup.bench).slice(0, 15).map((player, index) => <li key={`${player.name}-${index}`}><span className="font-mono">{player.jersey ?? ''}</span>{player.name}<small>{player.position}</small></li>)}
                </ol>
                {lineup.starters.length > 0 && lineup.bench.length > 0 && <p className="bench"><b>Bench:</b> {lineup.bench.map((player) => player.name).join(', ')}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {match.news.length > 0 && (
        <section className="hub section-wrap">
          <HubHeading kicker="COVERAGE" title="Read" emphasis="more" />
          <NewsGrid items={match.news} />
        </section>
      )}

      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'SportsEvent',
        name: `${match.away.name} vs ${match.home.name}`,
        startDate: match.date,
        eventStatus: 'https://schema.org/EventScheduled',
        sport: config.sport,
        location: match.venue ? { '@type': 'Place', name: match.venue, address: match.city } : undefined,
        homeTeam: { '@type': 'SportsTeam', name: match.home.name, logo: match.home.logo },
        awayTeam: { '@type': 'SportsTeam', name: match.away.name, logo: match.away.logo },
        competitor: [{ '@type': 'SportsTeam', name: match.home.name }, { '@type': 'SportsTeam', name: match.away.name }],
        url: absoluteUrl(matchHref(league, id)),
      }} />
    </PageShell>
  )
}
