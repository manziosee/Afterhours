/** Client-safe standings config & types. */

export type StandingsKey = 'soccer-eng' | 'soccer-esp' | 'soccer-ita' | 'soccer-ger' | 'soccer-fra' | 'nba' | 'nfl' | 'nhl' | 'mlb' | 'ncaam' | 'ncaaw' | 'ncaaf'

export type Zone = 'ucl' | 'europe' | 'releg' | 'playoff' | 'up' | 'down'

export type StandingsGroup = {
  name: string
  rows: Array<{ rank: number; id?: string; team: string; abbr: string; logo?: string; values: string[]; zone?: Zone }>
}

export type StandingsTable = { key: StandingsKey; season: string; columns: string[]; groups: StandingsGroup[] }

type Column = { label: string; stat: string }

const soccer: Column[] = [
  { label: 'P', stat: 'gamesPlayed' }, { label: 'W', stat: 'wins' }, { label: 'D', stat: 'ties' }, { label: 'L', stat: 'losses' },
  { label: 'GF', stat: 'pointsFor' }, { label: 'GA', stat: 'pointsAgainst' }, { label: 'GD', stat: 'pointDifferential' }, { label: 'Pts', stat: 'points' },
]
const soccerZones = (index: number, total: number): Zone | undefined => (index < 4 ? 'ucl' : index < 6 ? 'europe' : index >= total - 3 ? 'releg' : undefined)

export const STANDINGS_LEAGUES: Record<StandingsKey, {
  label: string
  short: string
  path: string
  kind: 'table' | 'poll'
  sort?: 'rank' | 'seed' | 'points' | 'pct'
  columns: Column[]
  zones?: (index: number, total: number) => Zone | undefined
  legend?: Array<{ zone: Zone; label: string }>
}> = {
  'soccer-eng': { label: 'Premier League', short: 'EPL', path: 'soccer/eng.1', kind: 'table', sort: 'rank', columns: soccer, zones: soccerZones, legend: [{ zone: 'ucl', label: 'Champions League' }, { zone: 'europe', label: 'Europa / Conference' }, { zone: 'releg', label: 'Relegation' }] },
  'soccer-esp': { label: 'LaLiga', short: 'LaLiga', path: 'soccer/esp.1', kind: 'table', sort: 'rank', columns: soccer, zones: soccerZones, legend: [{ zone: 'ucl', label: 'Champions League' }, { zone: 'europe', label: 'Europa / Conference' }, { zone: 'releg', label: 'Relegation' }] },
  'soccer-ita': { label: 'Serie A', short: 'Serie A', path: 'soccer/ita.1', kind: 'table', sort: 'rank', columns: soccer, zones: soccerZones, legend: [{ zone: 'ucl', label: 'Champions League' }, { zone: 'europe', label: 'Europa / Conference' }, { zone: 'releg', label: 'Relegation' }] },
  'soccer-ger': { label: 'Bundesliga', short: 'Bundesliga', path: 'soccer/ger.1', kind: 'table', sort: 'rank', columns: soccer, zones: soccerZones, legend: [{ zone: 'ucl', label: 'Champions League' }, { zone: 'europe', label: 'Europa / Conference' }, { zone: 'releg', label: 'Relegation' }] },
  'soccer-fra': { label: 'Ligue 1', short: 'Ligue 1', path: 'soccer/fra.1', kind: 'table', sort: 'rank', columns: soccer, zones: soccerZones, legend: [{ zone: 'ucl', label: 'Champions League' }, { zone: 'europe', label: 'Europa / Conference' }, { zone: 'releg', label: 'Relegation' }] },
  mlb: {
    label: 'MLB', short: 'MLB', path: 'baseball/mlb', kind: 'table', sort: 'pct',
    columns: [{ label: 'W', stat: 'wins' }, { label: 'L', stat: 'losses' }, { label: 'PCT', stat: 'winPercent' }, { label: 'GB', stat: 'gamesBehind' }, { label: 'HOME', stat: 'Home' }, { label: 'AWAY', stat: 'Road' }, { label: 'STRK', stat: 'streak' }],
    zones: (index) => (index < 6 ? 'playoff' : undefined),
    legend: [{ zone: 'playoff', label: 'Playoff position' }],
  },
  nba: {
    label: 'NBA', short: 'NBA', path: 'basketball/nba', kind: 'table', sort: 'seed',
    columns: [{ label: 'W', stat: 'wins' }, { label: 'L', stat: 'losses' }, { label: 'PCT', stat: 'winPercent' }, { label: 'GB', stat: 'gamesBehind' }, { label: 'HOME', stat: 'Home' }, { label: 'AWAY', stat: 'Road' }, { label: 'STRK', stat: 'streak' }],
    zones: (index) => (index < 6 ? 'playoff' : index < 10 ? 'europe' : undefined),
    legend: [{ zone: 'playoff', label: 'Playoffs' }, { zone: 'europe', label: 'Play-in' }],
  },
  nfl: {
    label: 'NFL', short: 'NFL', path: 'football/nfl', kind: 'table', sort: 'seed',
    columns: [{ label: 'W', stat: 'wins' }, { label: 'L', stat: 'losses' }, { label: 'T', stat: 'ties' }, { label: 'PCT', stat: 'winPercent' }, { label: 'PF', stat: 'pointsFor' }, { label: 'PA', stat: 'pointsAgainst' }, { label: 'DIFF', stat: 'differential' }, { label: 'STRK', stat: 'streak' }],
    zones: (index) => (index < 7 ? 'playoff' : undefined),
    legend: [{ zone: 'playoff', label: 'Playoff seed' }],
  },
  nhl: {
    label: 'NHL', short: 'NHL', path: 'hockey/nhl', kind: 'table', sort: 'points',
    columns: [{ label: 'GP', stat: 'gamesPlayed' }, { label: 'W', stat: 'wins' }, { label: 'L', stat: 'losses' }, { label: 'OTL', stat: 'otLosses' }, { label: 'PTS', stat: 'points' }, { label: 'GF', stat: 'pointsFor' }, { label: 'GA', stat: 'pointsAgainst' }, { label: 'DIFF', stat: 'pointDifferential' }],
    zones: (index) => (index < 8 ? 'playoff' : undefined),
    legend: [{ zone: 'playoff', label: 'Playoff position' }],
  },
  ncaam: { label: "NCAA Men's Basketball", short: 'NCAAM', path: 'basketball/mens-college-basketball', kind: 'poll', columns: [], legend: [{ zone: 'up', label: 'Moved up' }, { zone: 'down', label: 'Moved down' }] },
  ncaaw: { label: "NCAA Women's Basketball", short: 'NCAAW', path: 'basketball/womens-college-basketball', kind: 'poll', columns: [], legend: [{ zone: 'up', label: 'Moved up' }, { zone: 'down', label: 'Moved down' }] },
  ncaaf: { label: 'NCAA Football', short: 'NCAAF', path: 'football/college-football', kind: 'poll', columns: [], legend: [{ zone: 'up', label: 'Moved up' }, { zone: 'down', label: 'Moved down' }] },
}

export const STANDINGS_ORDER: StandingsKey[] = ['soccer-eng', 'nba', 'nfl', 'nhl', 'soccer-esp', 'soccer-ita', 'soccer-ger', 'soccer-fra', 'mlb', 'ncaam', 'ncaaw', 'ncaaf']
