import { fetchJson } from './fetch'
import { STANDINGS_ORDER, STANDINGS_LEAGUES, type StandingsGroup, type StandingsKey, type StandingsTable } from './standings-config'

export { STANDINGS_ORDER, STANDINGS_LEAGUES, type StandingsGroup, type StandingsKey, type StandingsTable }

type Stat = { name: string; displayValue: string; value?: number }
type Entry = { team: { id?: string; displayName: string; shortDisplayName?: string; abbreviation: string; logos?: Array<{ href: string }> }; stats: Stat[]; note?: { color?: string; description?: string } }
type Node = { name?: string; abbreviation?: string; children?: Node[]; standings?: { seasonDisplayName?: string; entries: Entry[] } }

const statOf = (entry: Entry, name: string) => entry.stats.find((s) => s.name === name)
const display = (entry: Entry, name: string) => statOf(entry, name)?.displayValue ?? '–'
const num = (entry: Entry, name: string) => Number(statOf(entry, name)?.value ?? statOf(entry, name)?.displayValue ?? 0)

/** Collect every node that holds standings entries (conferences, divisions or the single league table). */
function leaves(node: Node): Node[] {
  if (node.standings?.entries?.length) return [node]
  return (node.children ?? []).flatMap(leaves)
}

function proStandings(key: StandingsKey, data: Node | null): StandingsTable {
  const config = STANDINGS_LEAGUES[key]
  const groups = data ? leaves(data) : []
  const season = groups[0]?.standings?.seasonDisplayName ?? ''
  return {
    key,
    season,
    columns: config.columns.map((column) => column.label),
    groups: groups.map((group): StandingsGroup => {
      const entries = [...group.standings!.entries]
      if (config.sort === 'rank') entries.sort((a, b) => num(a, 'rank') - num(b, 'rank'))
      if (config.sort === 'seed') entries.sort((a, b) => num(a, 'playoffSeed') - num(b, 'playoffSeed'))
      if (config.sort === 'pct') entries.sort((a, b) => num(b, 'winPercent') - num(a, 'winPercent') || num(b, 'wins') - num(a, 'wins'))
      if (config.sort === 'points') entries.sort((a, b) => num(b, 'points') - num(a, 'points') || num(b, 'wins') - num(a, 'wins'))
      return {
        name: key.startsWith('soccer') || groups.length === 1 ? 'Table' : group.name ?? '',
        rows: entries.map((entry, index) => ({
          rank: index + 1,
          id: entry.team.id,
          team: entry.team.displayName,
          abbr: entry.team.abbreviation,
          logo: entry.team.logos?.[0]?.href,
          values: config.columns.map((column) => display(entry, column.stat)),
          zone: config.zones?.(index, entries.length),
        })),
      }
    }),
  }
}

type Rank = { current: number; previous: number; points: number; firstPlaceVotes: number; recordSummary: string; trend?: string; team: { id?: string; location: string; nickname?: string; abbreviation: string; logos?: Array<{ href: string }>; logo?: string } }

async function pollStandings(key: StandingsKey, path: string): Promise<StandingsTable> {
  const data = await fetchJson<{ rankings?: Array<{ name: string; headline?: string; ranks: Rank[] }> }>(`https://site.api.espn.com/apis/site/v2/sports/${path}/rankings`, 3600)
  const poll = data?.rankings?.find((ranking) => /AP Top 25|Playoff Committee/i.test(ranking.name)) ?? data?.rankings?.[0]
  return {
    key,
    season: poll?.headline ?? '',
    columns: ['Record', 'Prev', 'Pts'],
    groups: poll ? [{
      name: poll.name,
      rows: poll.ranks.map((rank) => ({
        rank: rank.current,
        id: rank.team.id,
        team: `${rank.team.location}${rank.team.nickname && rank.team.nickname !== rank.team.location ? ` ${rank.team.nickname}` : ''}`,
        abbr: rank.team.abbreviation,
        logo: rank.team.logos?.[0]?.href ?? rank.team.logo,
        values: [rank.recordSummary, rank.previous ? String(rank.previous) : 'NR', rank.points ? String(rank.points) : '–'],
        zone: rank.previous && rank.current < rank.previous ? 'up' : rank.previous && rank.current > rank.previous ? 'down' : undefined,
      })),
    }] : [],
  }
}

export async function getStandings(key: StandingsKey): Promise<StandingsTable> {
  const config = STANDINGS_LEAGUES[key]
  if (config.kind === 'poll') return pollStandings(key, config.path)
  const data = await fetchJson<Node>(`https://site.api.espn.com/apis/v2/sports/${config.path}/standings`, 900)
  return proStandings(key, data)
}

export async function getAllStandings() {
  const tables = await Promise.all(STANDINGS_ORDER.map(getStandings))
  return tables.filter((table) => table.groups.some((group) => group.rows.length))
}
