import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AutoRefresh } from '@/components/live/auto-refresh'
import { HubHeading, NewsGrid } from '@/components/live/blocks'
import { GameCard } from '@/components/live/scoreboard'
import { When } from '@/components/live/when'
import { JsonLd, PageShell } from '@/components/page-shell'
import { FollowButton } from '@/components/sport/follow-button'
import { isLeague, LEAGUES, leagueHref, matchHref, teamHref } from '@/lib/live/leagues'
import { getTeamPage } from '@/lib/live/team'
import { absoluteUrl, site } from '@/lib/site'
import { idFromSlug } from '@/lib/slug'

type Props = { params: Promise<{ league: string; team: string }> }

export const revalidate = 120

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { league, team } = await params
  if (!isLeague(league)) return {}
  const data = await getTeamPage(league, idFromSlug(team))
  if (!data) return {}
  const name = data.team.name
  const title = `${name} fixtures, results & news`
  const description = `${name} (${LEAGUES[league].label}): next match, latest results, scores and news.${data.team.standing ? ` Currently ${data.team.standing}.` : ''}`
  const href = teamHref(league, data.team.id, name)
  return { title, description, alternates: { canonical: href }, openGraph: { title: `${title} | ${site.name}`, description, url: href, images: data.team.logo ? [data.team.logo] : undefined } }
}

export default async function TeamPage({ params }: Props) {
  const { league, team } = await params
  if (!isLeague(league)) notFound()
  const data = await getTeamPage(league, idFromSlug(team))
  if (!data) notFound()
  const { team: info, results, fixtures, news } = data
  const config = LEAGUES[league]
  const next = fixtures[0]
  const color = info.color ? `#${info.color}` : undefined
  const form = results.slice(0, 5).map((game) => {
    const mine = game.home.id === info.id ? game.home : game.away
    const theirs = game.home.id === info.id ? game.away : game.home
    return mine.winner ? 'W' : theirs.winner ? 'L' : 'D'
  })

  return (
    <PageShell active="Sport" accent={color} crumbs={[{ name: 'Home', href: '/' }, { name: 'Sport', href: '/category/sport' }, { name: config.label, href: leagueHref(league) }, { name: info.name, href: teamHref(league, info.id, info.name) }]}>
      <AutoRefresh every={60_000} enabled={next?.state === 'in'} startsAt={next?.state === 'pre' ? next.date : undefined} />
      <section className="detail-hero team-hero" style={{ '--team': color ?? 'var(--ink)' } as React.CSSProperties}>
        {info.logo && <img className="team-hero-logo" src={info.logo} alt={`${info.name} crest`} width={150} height={150} />}
        <div>
          <span className="section-kicker">{config.label.toUpperCase()}{info.venue ? ` · ${info.venue.toUpperCase()}` : ''}</span>
          <h1>{info.name}</h1>
          <div className="team-facts">
            {info.standing && <span><b>{info.standing}</b></span>}
            {info.record && <span>Record <b>{info.record}</b></span>}
            {form.length > 0 && <span className="form-guide">Form {form.map((result, index) => <i key={index} className={`form-${result}`}>{result}</i>)}</span>}
          </div>
          <FollowButton team={{ league, id: info.id, name: info.name, logo: info.logo }} />
        </div>
      </section>

      {next && (
        <section className="section-wrap next-match-wrap">
          <Link href={matchHref(league, next.id)} className="next-match">
            <span className="section-kicker"><i className="pulse-dot" />{next.state === 'in' ? 'LIVE NOW' : 'NEXT MATCH'}</span>
            <div className="next-match-teams">
              <span>{next.away.logo && <img src={next.away.logo} alt="" width={56} height={56} />}{next.away.short}</span>
              <b>{next.state === 'in' ? `${next.away.score} – ${next.home.score}` : 'vs'}</b>
              <span>{next.home.logo && <img src={next.home.logo} alt="" width={56} height={56} />}{next.home.short}</span>
            </div>
            <span className="next-match-when">{next.state === 'in' ? next.status : <When iso={next.date} mode="kickoff" />}{next.venue ? ` · ${next.venue}` : ''}{next.broadcast ? ` · 📺 ${next.broadcast}` : ''}</span>
          </Link>
        </section>
      )}

      <section className="hub section-wrap">
        <div className="team-columns">
          <div>
            <h2 className="column-title">Upcoming</h2>
            {fixtures.length ? <div className="game-stack">{fixtures.slice(next ? 1 : 0, 7).map((game) => <GameCard key={game.id} game={game} />)}</div> : <p className="live-empty">No fixtures scheduled yet.</p>}
          </div>
          <div>
            <h2 className="column-title">Results</h2>
            {results.length ? <div className="game-stack">{results.slice(0, 6).map((game) => <GameCard key={game.id} game={game} />)}</div> : <p className="live-empty">No results yet this season.</p>}
          </div>
        </div>
      </section>

      {news.length > 0 && (
        <section className="hub section-wrap">
          <HubHeading kicker="LATEST" title={info.short} emphasis="news" />
          <NewsGrid items={news} />
        </section>
      )}
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'SportsTeam', name: info.name, sport: config.sport, logo: info.logo, memberOf: { '@type': 'SportsOrganization', name: config.label }, url: absoluteUrl(teamHref(league, info.id, info.name)) }} />
    </PageShell>
  )
}
