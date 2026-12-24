import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowUpRight } from 'lucide-react'
import { HubHeading, NewsGrid } from '@/components/live/blocks'
import { GameCard } from '@/components/live/scoreboard'
import { AutoRefresh } from '@/components/live/auto-refresh'
import { Standings } from '@/components/live/standings'
import { JsonLd, PageShell } from '@/components/page-shell'
import { isLeague, LEAGUE_ORDER, LEAGUES, leagueHref, teamHref } from '@/lib/live/leagues'
import { getEspnNews, getScoreboard } from '@/lib/live/sports'
import { getStandings } from '@/lib/live/standings'
import { getLeagueTeams } from '@/lib/live/team'
import { absoluteUrl, site } from '@/lib/site'

type Props = { params: Promise<{ league: string }> }

export const revalidate = 60
export const dynamicParams = false

export function generateStaticParams() {
  return LEAGUE_ORDER.map((league) => ({ league }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { league } = await params
  if (!isLeague(league)) return {}
  const config = LEAGUES[league]
  const title = `${config.label} scores, fixtures, table & news`
  const description = `Live ${config.label} scores, upcoming fixtures, the full ${config.standings ? 'table' : 'schedule'}, every team and the latest news. ${config.blurb ?? ''}`.trim()
  return { title, description, alternates: { canonical: leagueHref(league) }, openGraph: { title: `${title} | ${site.name}`, description, url: leagueHref(league) } }
}

export default async function LeaguePage({ params }: Props) {
  const { league } = await params
  if (!isLeague(league)) notFound()
  const config = LEAGUES[league]
  const [games, table, teams, news] = await Promise.all([
    getScoreboard(league),
    config.standings ? getStandings(config.standings) : Promise.resolve(null),
    getLeagueTeams(league),
    getEspnNews(config.path, `ESPN ${config.label}`),
  ])
  const live = games.filter((game) => game.state === 'in')
  const nextStart = games.filter((game) => game.state === 'pre').map((game) => game.date).sort()[0]
  const hasTable = table?.groups.some((group) => group.rows.length)

  return (
    <PageShell active="Sport" crumbs={[{ name: 'Home', href: '/' }, { name: 'Sport', href: '/category/sport' }, { name: config.label, href: leagueHref(league) }]}>
      <AutoRefresh enabled={live.length > 0} startsAt={nextStart} />
      <section className="detail-hero league-hero">
        <span className="section-kicker"><i className="pulse-dot" />{config.sport.toUpperCase()} · {live.length ? `${live.length} LIVE NOW` : `${games.length} GAMES THIS WEEK`}</span>
        <h1>{config.label}</h1>
        {config.blurb && <p>{config.blurb}</p>}
        <div className="league-switch">{LEAGUE_ORDER.filter((key) => key !== league).map((key) => <Link prefetch={false} key={key} href={leagueHref(key)}>{LEAGUES[key].label}</Link>)}</div>
      </section>

      <section className="hub section-wrap">
        <HubHeading kicker="SCORES & FIXTURES" title="This" emphasis="week" note="Tap any game for the full match centre: timeline, stats and lineups." />
        {games.length ? <div className="game-grid">{games.slice(0, 18).map((game) => <GameCard key={game.id} game={game} />)}</div> : <p className="live-empty">No {config.label} games in this window — the schedule picks up again soon.</p>}
      </section>

      {hasTable && table && (
        <section className="hub section-wrap">
          <HubHeading kicker={table.season || 'STANDINGS'} title="The" emphasis="table" />
          <Standings tables={[table]} linkLeague={league} />
        </section>
      )}

      {teams.length > 0 && (
        <section className="hub section-wrap">
          <HubHeading kicker={`${teams.length} TEAMS`} title="Pick a" emphasis="team" note="Fixtures, results and news for every club — follow yours to pin their games." />
          <div className="team-directory">
            {teams.map((team) => (
              <Link key={team.id} href={teamHref(league, team.id, team.name)} className="team-tile" style={team.color ? { '--team': `#${team.color}` } as React.CSSProperties : undefined}>
                {team.logo ? <img src={team.logo} alt="" width={40} height={40} loading="lazy" /> : <span className="logo-fallback">{team.abbr}</span>}
                <span>{team.name}</span>
                <ArrowUpRight size={14} />
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="hub section-wrap">
        <HubHeading kicker="LATEST" title={config.label} emphasis="news" />
        <NewsGrid items={news.slice(0, 9)} />
      </section>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'SportsOrganization', name: config.label, sport: config.sport, url: absoluteUrl(leagueHref(league)) }} />
    </PageShell>
  )
}
