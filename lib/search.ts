import { CATEGORIES, categoryHref } from './site'
import { getStorySummaries } from './stories'
import { fetchJson } from './live/fetch'
import { LEAGUE_ORDER, LEAGUES, leagueHref, teamHref, type LeagueKey } from './live/leagues'
import { movieHref } from './live/movie-detail'
import { artistHref, CHART_COUNTRIES } from './live/music'
import { getLeagueTeams, getTeamPage } from './live/team'
import { isLeague, type Game } from './live/leagues'
import { getGoogleNews } from './live/world-sports'
import { getRss } from './live/fetch'
import type { NewsItem } from './live/fetch'

export type SearchHit = { type: 'Story' | 'Team' | 'League' | 'Movie' | 'Artist' | 'Page'; title: string; subtitle?: string; href: string; image?: string }

const normalise = (text: string) => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Score: whole-word prefix matches beat substring matches; shorter titles win ties. */
function score(text: string, query: string) {
  const haystack = normalise(text)
  if (haystack === query) return 100
  if (haystack.startsWith(query)) return 80
  if (haystack.split(/[^a-z0-9]+/).some((word) => word.startsWith(query))) return 60
  if (haystack.includes(query)) return 40
  return 0
}

const PAGES: SearchHit[] = [
  { type: 'Page', title: 'Weekend box office', subtitle: 'Top 10 films in US & Canada cinemas', href: '/box-office' },
  { type: 'Page', title: 'Poster Reveal — daily movie game', subtitle: 'Guess the film from a blurred poster', href: '/play' },
  { type: 'Page', title: 'This week in culture', subtitle: 'The week in film, music, sport and art', href: '/this-week' },
  { type: 'Page', title: `${new Date().getUTCFullYear()} in review`, subtitle: 'The year’s biggest films and most-read stories', href: `/year/${new Date().getUTCFullYear()}` },
  { type: 'Page', title: 'Crypto prices — Bitcoin, Ethereum and more', subtitle: 'Live prices and the Fear & Greed index', href: '/category/money#crypto' },
  { type: 'Page', title: 'Exchange rates & currency converter', subtitle: 'Dollar to franc, shilling, naira, euro and more', href: '/category/money#currencies' },
  { type: 'Page', title: 'Stock market today', subtitle: 'S&P 500, Dow, Nasdaq, FTSE, gold and oil', href: '/category/money' },
  { type: 'Page', title: 'Cricket, rugby, volleyball, hockey & table tennis', subtitle: 'World sports scores', href: '/category/sport#world-sports' },
  { type: 'Page', title: 'Golf leaderboards', subtitle: 'PGA Tour, LPGA and DP World Tour', href: '/category/sport#more-sports' },
  ...Object.entries(CHART_COUNTRIES).map(([code, country]) => ({ type: 'Page' as const, title: `Top songs in ${country.name}`, subtitle: 'Apple Music chart', href: `/charts/${code}`, image: `https://flagcdn.com/w80/${code}.png` })),
  ...CATEGORIES.map((category) => ({ type: 'Page' as const, title: category, subtitle: 'Section', href: categoryHref(category) })),
]

const TEAM_LEAGUES: LeagueKey[] = LEAGUE_ORDER.filter((league) => league !== 'ucl')

export async function search(raw: string): Promise<SearchHit[]> {
  const query = normalise(raw.trim())
  if (query.length < 2) return []
  const term = encodeURIComponent(raw.trim())

  const [stories, teamLists, movies, artists] = await Promise.all([
    getStorySummaries(),
    Promise.all(TEAM_LEAGUES.map(async (league) => ({ league, teams: await getLeagueTeams(league) }))),
    fetchJson<{ results?: Array<{ trackId: number; trackName: string; releaseDate?: string; primaryGenreName?: string; artworkUrl100?: string }> }>(`https://itunes.apple.com/search?term=${term}&entity=movie&limit=6&country=us`, 3600),
    fetchJson<{ results?: Array<{ artistId: number; artistName: string; primaryGenreName?: string }> }>(`https://itunes.apple.com/search?term=${term}&entity=musicArtist&limit=4&country=us`, 3600),
  ])

  const ranked: Array<SearchHit & { score: number }> = []
  for (const story of stories) {
    const value = Math.max(score(story.title, query), score(story.detail, query) / 2)
    if (value) ranked.push({ type: 'Story', title: story.title, subtitle: story.category, href: `/stories/${story.slug}`, image: story.image, score: value + 5 })
  }
  for (const league of LEAGUE_ORDER) {
    const value = Math.max(score(LEAGUES[league].label, query), score(LEAGUES[league].sport, query) / 2)
    if (value) ranked.push({ type: 'League', title: LEAGUES[league].label, subtitle: LEAGUES[league].sport, href: leagueHref(league), score: value + 10 })
  }
  for (const { league, teams } of teamLists) {
    for (const team of teams) {
      const value = Math.max(score(team.name, query), score(team.short, query), team.abbr.toLowerCase() === query ? 70 : 0)
      if (value) ranked.push({ type: 'Team', title: team.name, subtitle: LEAGUES[league].label, href: teamHref(league, team.id, team.name), image: team.logo, score: value + (league.startsWith('ncaa') || league === 'cfb' ? 0 : 4) })
    }
  }
  for (const page of PAGES) {
    const value = score(page.title, query)
    if (value) ranked.push({ ...page, score: value })
  }
  const best = ranked.sort((a, b) => b.score - a.score || a.title.length - b.title.length)
  const local = best.filter((hit) => hit.type !== 'Team').slice(0, 8)
  // One card per team name (ESPN lists some college teams in several leagues), and only close matches.
  const teams = best
    .filter((hit) => hit.type === 'Team' && hit.score >= 64)
    .filter((hit, index, list) => list.findIndex((other) => other.title === hit.title) === index)
    .slice(0, 4)

  const movieHits: SearchHit[] = (movies?.results ?? []).map((movie) => ({ type: 'Movie', title: movie.trackName, subtitle: [movie.primaryGenreName, movie.releaseDate?.slice(0, 4)].filter(Boolean).join(' · '), href: movieHref(String(movie.trackId), movie.trackName), image: movie.artworkUrl100 }))
  const artistHits: SearchHit[] = (artists?.results ?? []).filter((artist, index, list) => score(artist.artistName, query) >= 80 && normalise(artist.artistName).length <= query.length + 2 && list.findIndex((other) => other.artistName.toLowerCase() === artist.artistName.toLowerCase()) === index).map((artist) => ({ type: 'Artist', title: artist.artistName, subtitle: artist.primaryGenreName, href: artistHref(String(artist.artistId), artist.artistName) }))

  return [...local, ...teams, ...movieHits, ...artistHits].map((hit) => ({ type: hit.type, title: hit.title, subtitle: hit.subtitle, href: hit.href, image: hit.image }))
}

export type Topic = { title: string; description?: string; extract?: string; image?: string; href: string; wiki: string }
export type TeamGames = { team: string; href: string; logo?: string; live?: Game; last?: Game; next?: Game }
export type SearchResponse = { query: string; results: SearchHit[]; knowledge?: Topic; topics: Topic[]; news: NewsItem[]; games?: TeamGames }

export const topicHref = (title: string) => `/topic/${encodeURIComponent(title.replace(/ /g, '_'))}`
export const wikiHref = (title: string) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`

type WikiPage = { index?: number; title: string; description?: string; extract?: string; thumbnail?: { source: string } }
const isDisambiguation = (page: { description?: string; extract?: string }) => page.description === 'Topics referred to by the same term' || /may (also )?refer to:?$/.test(page.extract ?? '')

/** Everyone and everything on Wikipedia that matches — "Drake" finds the rapper, the explorer, the quarterback… */
export async function searchTopics(raw: string, limit = 9): Promise<Topic[]> {
  const url = `https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search&gsrsearch=${encodeURIComponent(raw)}&gsrlimit=${limit + 1}&prop=pageimages|description|extracts&piprop=thumbnail&pithumbsize=480&exintro=1&explaintext=1&exsentences=3&exlimit=${limit + 1}`
  let data = await fetchJson<{ query?: { pages?: WikiPage[] }; error?: unknown }>(url, 3600)
  // Wikipedia's search sometimes answers "too busy": ask again uncached, then fall back to the exact page.
  if (!data?.query?.pages?.length) data = await fetchJson<{ query?: { pages?: WikiPage[] }; error?: unknown }>(`${url}&retry=${Date.now() % 1000}`, 0)
  if (!data?.query?.pages?.length) {
    const page = await fetchJson<{ type?: string; title: string; description?: string; extract?: string; thumbnail?: { source: string } }>(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(raw.trim().replace(/ /g, '_'))}`, 3600)
    return page && page.type === 'standard' ? [{ title: page.title, description: page.description, extract: page.extract, image: page.thumbnail?.source, href: topicHref(page.title), wiki: wikiHref(page.title) }] : []
  }
  return (data?.query?.pages ?? [])
    .sort((a, b) => (a.index ?? 99) - (b.index ?? 99))
    .filter((page) => !isDisambiguation(page))
    .slice(0, limit)
    .map((page) => ({ title: page.title, description: page.description, extract: page.extract, image: page.thumbnail?.source, href: topicHref(page.title), wiki: wikiHref(page.title) }))
}

const MUSIC = /singer|rapper|musician|band|DJ|disc jockey|songwriter|record producer|musical|music group|duo|vocalist|composer/i
const SPORTS_CLUB = /football club|soccer club|basketball team|ice hockey team|baseball team|American football team|sports club|football team/i

const LEAGUE_WORDS: Record<string, RegExp> = {
  NBA: /National Basketball Association/i, NFL: /National Football League/i, NHL: /National Hockey League/i, MLB: /Major League Baseball/i,
  'Premier League': /football club/i, LaLiga: /football club/i, 'Serie A': /football club/i, Bundesliga: /football club/i, 'Ligue 1': /football club/i,
}

/** Which Wikipedia page is "the" answer: when the search clearly found one of our teams, prefer its club page. */
function pickKnowledge(topics: Topic[], results: SearchHit[]) {
  const strongTeam = results.find((hit) => hit.type === 'Team')
  if (strongTeam) {
    const team = normalise(strongTeam.title).replace(/^la /, 'los angeles ')
    // The club's own page ("Los Angeles Lakers"), not its season ("2026–27 … season") or a namesake ("Coachella Valley Lakers").
    const league = LEAGUE_WORDS[strongTeam.subtitle ?? '']
    const sporty = (topic: Topic) => (league ?? SPORTS_CLUB).test(topic.description ?? '') || /\b(team|club)\b/i.test(topic.description ?? '')
    const exact = topics.find((topic) => { const name = normalise(stripTitle(topic.title)); return sporty(topic) && (name === team || (name.startsWith(team) && !/season|history|list of/i.test(topic.title))) })
    if (exact) return exact
    const club = topics.slice(0, 6).find((topic) => (league ? league.test(topic.description ?? '') : SPORTS_CLUB.test(topic.description ?? '')) && !/season|G League|reserve|women's|academy/i.test(`${topic.title} ${topic.description}`))
    if (club) return club
  }
  return topics[0]
}

/** A word that tells Google News which "Drake" we mean, taken from the Wikipedia description. */
const CONTEXT: Array<[RegExp, string]> = [
  [/rapper/i, 'rapper'], [/singer|musician|songwriter|vocalist|band|music group|duo|DJ/i, 'music'], [/actor|actress/i, 'actor'], [/film director|filmmaker/i, 'director'],
  [/basketball/i, 'basketball'], [/association football|soccer|footballer/i, 'football'], [/American football|quarterback/i, 'NFL'], [/ice hockey/i, 'hockey'], [/tennis/i, 'tennis'], [/boxer|boxing/i, 'boxing'],
  [/racing driver|Formula One/i, 'F1'], [/cryptocurrency/i, 'crypto'], [/physicist|scientist|chemist|mathematician/i, 'scientist'], [/politician|president|prime minister/i, 'politics'], [/company|corporation/i, 'company'], [/film\b/i, 'film'],
]
const stripTitle = (title: string) => title.replace(/\s*\(.*?\)\s*$/, '').replace(/\s+(F\.?C\.?|CF|A\.?F\.?C\.?|S\.?C\.?)$/i, '').trim()

export function newsQuery(query: string, knowledge?: Pick<Topic, 'title' | 'description'>) {
  if (!knowledge) return query
  const name = stripTitle(knowledge.title)
  // "golden state" → "Golden State Warriors": search the full name when the answer extends what was typed.
  if (normalise(name).startsWith(normalise(query)) && name.length > query.length + 2) return `"${name}"`
  // "drake" → "Drake rapper": add one word of context for names that mean several things.
  const hint = CONTEXT.find(([pattern]) => pattern.test(knowledge.description ?? ''))?.[1]
  return hint && !normalise(query).includes(normalise(hint)) ? `${query} ${hint}` : query
}

const DAY = 86_400_000

/** Today's news first: nothing older than a week (two weeks if there's very little), newest first, no repeats. */
export function freshNews(items: NewsItem[], mustMention: string) {
  const words = normalise(mustMention).split(/\s+/).filter((word) => word.length > 1)
  const seen = new Set<string>()
  const unique = items
    .filter((item) => item.date && !Number.isNaN(Date.parse(item.date)))
    .filter((item) => { const key = normalise(item.title).slice(0, 60); return !seen.has(key) && seen.add(key) })
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
  const onTopic = unique.filter((item) => words.every((word) => normalise(`${item.title} ${item.summary ?? ''}`).includes(word)))
  const pool = onTopic.length >= 3 ? onTopic : unique
  const week = pool.filter((item) => Date.now() - Date.parse(item.date) < 7 * DAY)
  return (week.length >= 3 ? week : pool.filter((item) => Date.now() - Date.parse(item.date) < 14 * DAY)).slice(0, 10)
}

export async function webNews(query: string) {
  const first = await getGoogleNews(query, 30, 600, false)
  if (first.length) return first
  // Google sometimes refuses a request: try its UK edition, which is a separate feed.
  const items = await getRss(`https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-GB&gl=GB&ceid=GB:en`, 'Google News', 30, 0, false)
  return items.map((item) => {
    const split = item.title.lastIndexOf(' - ')
    return split > 0 ? { ...item, title: item.title.slice(0, split), source: item.title.slice(split + 3), summary: undefined } : { ...item, summary: undefined }
  })
}

/** Our own pages first, then the whole web: Wikipedia for who or what it is, Google News for what's happening now. */
export async function globalSearch(raw: string): Promise<SearchResponse> {
  const query = raw.trim()
  if (query.length < 2) return { query, results: [], topics: [], news: [] }
  const [results, topics] = await Promise.all([search(query), searchTopics(query)])
  const knowledge = pickKnowledge(topics, results)
  const rest = topics.filter((topic) => topic !== knowledge)
  // An artist called "Kevin Durant" or "Golden State Baptist College" is noise when the answer isn't a musician.
  const musical = !knowledge || MUSIC.test(knowledge.description ?? '')
  const cleaned = musical ? results : results.filter((hit) => hit.type !== 'Artist')
  const q = newsQuery(query, knowledge)
  const [news, games] = await Promise.all([webNews(q).then((items) => freshNews(items, q.startsWith('"') ? q.slice(1, -1) : query)), teamGames(results)])
  return { query, results: cleaned, knowledge, topics: rest, news, ...(games ? { games } : {}) }
}

/** Searching a team shows its live game, latest result and next game straight away, from ESPN. */
async function teamGames(results: SearchHit[]): Promise<TeamGames | undefined> {
  const hit = results.find((result) => result.type === 'Team')
  const match = hit?.href.match(/^\/sport\/([a-z0-9]+)\/team\/(\d+)/)
  if (!hit || !match || !isLeague(match[1])) return undefined
  const page = await getTeamPage(match[1], match[2]).catch(() => null)
  if (!page) return undefined
  const live = [...page.fixtures, ...page.results].find((game) => game.state === 'in')
  const last = page.results.find((game) => game.state === 'post')
  const next = page.fixtures.find((game) => game.state === 'pre' && game.id !== live?.id)
  return live || last || next ? { team: hit.title, href: hit.href, logo: hit.image, live, last, next } : undefined
}
