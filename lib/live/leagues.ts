/** Client-safe league config & types (no server imports). */
import { slugify } from '../slug'
import type { StandingsKey } from './standings-config'

export type LeagueKey = 'epl' | 'laliga' | 'ucl' | 'seriea' | 'bundesliga' | 'ligue1' | 'nfl' | 'nba' | 'nhl' | 'mlb' | 'cfb' | 'ncaam' | 'ncaaw'

export const LEAGUES: Record<LeagueKey, { label: string; sport: string; path: string; group: 'Football' | 'US sports'; daysBack: number; daysAhead: number; standings?: StandingsKey; blurb?: string }> = {
  epl: { label: 'Premier League', sport: 'Football', path: 'soccer/eng.1', group: 'Football', daysBack: 2, daysAhead: 6, standings: 'soccer-eng', blurb: "England's top flight: 20 clubs, 38 games, three relegation places." },
  laliga: { label: 'LaLiga', sport: 'Football', path: 'soccer/esp.1', group: 'Football', daysBack: 2, daysAhead: 6, standings: 'soccer-esp', blurb: 'Spanish football at its best, from the Bernabéu to Montjuïc.' },
  ucl: { label: 'Champions League', sport: 'Football', path: 'soccer/uefa.champions', group: 'Football', daysBack: 2, daysAhead: 6, blurb: "Europe's elite club competition." },
  seriea: { label: 'Serie A', sport: 'Football', path: 'soccer/ita.1', group: 'Football', daysBack: 2, daysAhead: 6, standings: 'soccer-ita', blurb: 'Italian football: tactics, drama and the race for the Scudetto.' },
  bundesliga: { label: 'Bundesliga', sport: 'Football', path: 'soccer/ger.1', group: 'Football', daysBack: 2, daysAhead: 6, standings: 'soccer-ger', blurb: 'German football: full stadiums, high pressing and big goals.' },
  ligue1: { label: 'Ligue 1', sport: 'Football', path: 'soccer/fra.1', group: 'Football', daysBack: 2, daysAhead: 6, standings: 'soccer-fra', blurb: "France's top division and its next generation of stars." },
  nfl: { label: 'NFL', sport: 'American football', path: 'football/nfl', group: 'US sports', daysBack: 0, daysAhead: 0, standings: 'nfl', blurb: '32 teams, 17 games, one Super Bowl.' },
  nba: { label: 'NBA', sport: 'Basketball', path: 'basketball/nba', group: 'US sports', daysBack: 1, daysAhead: 1, standings: 'nba', blurb: 'Every game, every night — East and West.' },
  nhl: { label: 'NHL', sport: 'Hockey', path: 'hockey/nhl', group: 'US sports', daysBack: 1, daysAhead: 1, standings: 'nhl', blurb: 'The fastest game on ice, chasing the Stanley Cup.' },
  mlb: { label: 'MLB', sport: 'Baseball', path: 'baseball/mlb', group: 'US sports', daysBack: 1, daysAhead: 1, standings: 'mlb', blurb: 'Baseball from spring training to the World Series.' },
  ncaam: { label: "NCAA Men's", sport: 'Basketball', path: 'basketball/mens-college-basketball', group: 'US sports', daysBack: 0, daysAhead: 0, standings: 'ncaam', blurb: "College basketball and the AP Top 25 on the road to March Madness." },
  ncaaw: { label: "NCAA Women's", sport: 'Basketball', path: 'basketball/womens-college-basketball', group: 'US sports', daysBack: 0, daysAhead: 0, standings: 'ncaaw', blurb: "Women's college basketball and the AP Top 25." },
  cfb: { label: 'NCAA Football', sport: 'American football', path: 'football/college-football', group: 'US sports', daysBack: 0, daysAhead: 0, standings: 'ncaaf', blurb: 'College football and the College Football Playoff rankings.' },
}

export const LEAGUE_ORDER: LeagueKey[] = ['epl', 'nfl', 'nba', 'nhl', 'ucl', 'laliga', 'seriea', 'bundesliga', 'ligue1', 'mlb', 'ncaam', 'ncaaw', 'cfb']

export const isLeague = (value: string): value is LeagueKey => value in LEAGUES
export const leagueHref = (league: LeagueKey) => `/sport/${league}`
export const teamHref = (league: LeagueKey, id: string, name: string) => `/sport/${league}/team/${id}-${slugify(name)}`
export const matchHref = (league: LeagueKey, id: string) => `/sport/${league}/match/${id}`

export type Team = { id?: string; name: string; short: string; abbr: string; logo?: string; score?: string; record?: string; winner?: boolean }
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

