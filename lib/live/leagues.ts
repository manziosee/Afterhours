/** Client-safe league config & types (no server imports). */
export type LeagueKey = 'epl' | 'laliga' | 'ucl' | 'seriea' | 'nfl' | 'nba' | 'nhl' | 'cfb' | 'ncaam' | 'ncaaw'

export const LEAGUES: Record<LeagueKey, { label: string; sport: string; path: string; group: 'Football' | 'US sports'; daysBack: number; daysAhead: number }> = {
  epl: { label: 'Premier League', sport: 'Football', path: 'soccer/eng.1', group: 'Football', daysBack: 2, daysAhead: 6 },
  laliga: { label: 'LaLiga', sport: 'Football', path: 'soccer/esp.1', group: 'Football', daysBack: 2, daysAhead: 6 },
  ucl: { label: 'Champions League', sport: 'Football', path: 'soccer/uefa.champions', group: 'Football', daysBack: 2, daysAhead: 6 },
  seriea: { label: 'Serie A', sport: 'Football', path: 'soccer/ita.1', group: 'Football', daysBack: 2, daysAhead: 6 },
  nfl: { label: 'NFL', sport: 'American football', path: 'football/nfl', group: 'US sports', daysBack: 0, daysAhead: 0 },
  nba: { label: 'NBA', sport: 'Basketball', path: 'basketball/nba', group: 'US sports', daysBack: 1, daysAhead: 1 },
  nhl: { label: 'NHL', sport: 'Hockey', path: 'hockey/nhl', group: 'US sports', daysBack: 1, daysAhead: 1 },
  ncaam: { label: "NCAA Men's", sport: 'Basketball', path: 'basketball/mens-college-basketball', group: 'US sports', daysBack: 0, daysAhead: 0 },
  ncaaw: { label: "NCAA Women's", sport: 'Basketball', path: 'basketball/womens-college-basketball', group: 'US sports', daysBack: 0, daysAhead: 0 },
  cfb: { label: 'NCAA Football', sport: 'American football', path: 'football/college-football', group: 'US sports', daysBack: 0, daysAhead: 0 },
}

export const LEAGUE_ORDER: LeagueKey[] = ['epl', 'nfl', 'nba', 'nhl', 'ucl', 'laliga', 'seriea', 'ncaam', 'ncaaw', 'cfb']

export type Team = { name: string; short: string; abbr: string; logo?: string; score?: string; record?: string; winner?: boolean }
export type Game = {
  id: string
  league: LeagueKey
  date: string
  state: 'pre' | 'in' | 'post'
  status: string
  home: Team
  away: Team
  venue?: string
  broadcast?: string
  link?: string
}

