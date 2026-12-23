import { Prisma } from '@/lib/generated/prisma/client'
import { prisma } from '@/lib/db'
import { TIMEZONE, align, startOfLocalDay, type Range } from './range'

// ── SQL helpers ─────────────────────────────────────────────────────────────

const TABLES = {
  page_views: Prisma.raw('page_views'),
  users: Prisma.raw('users'),
  search_queries: Prisma.raw('search_queries'),
  suggestions: Prisma.raw('suggestions'),
  events: Prisma.raw('events'),
  error_logs: Prisma.raw('error_logs'),
  login_events: Prisma.raw('login_events'),
  news_items: Prisma.raw('news_items'),
  feed_fetches: Prisma.raw('feed_fetches'),
}
type Table = keyof typeof TABLES

/** A UTC instant as the timestamp-without-time-zone Prisma stores. */
const at = (date: Date) => Prisma.sql`(${date.toISOString()}::timestamptz AT TIME ZONE 'UTC')`
const between = (column: Prisma.Sql, start: Date, end: Date) => Prisma.sql`${column} >= ${at(start)} AND ${column} < ${at(end)}`
const inRange = (range: Range, column = Prisma.raw('created_at')) => between(column, range.start, range.end)
const local = (column: Prisma.Sql) => Prisma.sql`((${column} AT TIME ZONE 'UTC') AT TIME ZONE ${TIMEZONE})`
const bucketExpr = (bucket: 'hour' | 'day', column: Prisma.Sql) =>
  bucket === 'hour' ? Prisma.sql`to_char(${local(column)}, 'YYYY-MM-DD HH24')` : Prisma.sql`to_char(${local(column)}, 'YYYY-MM-DD')`

type Measure = 'count' | 'visitors' | 'bytes' | 'news'

/** A time series for the current and previous period, aligned bucket by bucket. */
export async function series(range: Range, table: Table, measure: Measure = 'count', where: Prisma.Sql = Prisma.sql`TRUE`, column = 'created_at') {
  const col = Prisma.raw(column)
  const value = measure === 'visitors' ? Prisma.sql`count(DISTINCT visitor_id)` : measure === 'bytes' ? Prisma.sql`coalesce(sum(bytes), 0)` : measure === 'news' ? Prisma.sql`coalesce(sum(new_items), 0)` : Prisma.sql`count(*)`
  const query = (start: Date, end: Date) => prisma.$queryRaw<Array<{ k: string; n: number }>>(Prisma.sql`
    SELECT ${bucketExpr(range.bucket, col)} AS k, (${value})::float8 AS n
    FROM ${TABLES[table]} WHERE ${between(col, start, end)} AND ${where} GROUP BY 1`)
  const currentEnd = range.bucket === 'hour' ? new Date(range.start.getTime() + 86_400_000) : range.end
  const previousEnd = range.bucket === 'hour' ? new Date(range.prevStart.getTime() + 86_400_000) : range.prevEnd
  const [current, previous] = await Promise.all([query(range.start, currentEnd), query(range.prevStart, previousEnd)])
  return { current: align(range.keys, current).slice(0, range.filled), previous: align(range.prevKeys, previous) }
}

/** One number for the current period and the same for the previous period. */
async function pair(range: Range, table: Table, value: Prisma.Sql, where: Prisma.Sql = Prisma.sql`TRUE`, column = 'created_at') {
  const col = Prisma.raw(column)
  const [row] = await prisma.$queryRaw<Array<{ current: number; previous: number }>>(Prisma.sql`
    SELECT
      (SELECT ${value} FROM ${TABLES[table]} WHERE ${between(col, range.start, range.end)} AND ${where})::float8 AS current,
      (SELECT ${value} FROM ${TABLES[table]} WHERE ${between(col, range.prevStart, range.prevEnd)} AND ${where})::float8 AS previous`)
  return { current: Number(row?.current ?? 0), previous: Number(row?.previous ?? 0) }
}

const COUNT = Prisma.sql`count(*)`

// ── Overview ────────────────────────────────────────────────────────────────

export async function getKpis(range: Range) {
  const [views, visitors, sessions, readTime, bytes, signups, logins, searches, suggestions, outbound, shares, errors, news] = await Promise.all([
    pair(range, 'page_views', COUNT),
    pair(range, 'page_views', Prisma.sql`count(DISTINCT visitor_id)`),
    pair(range, 'page_views', Prisma.sql`count(DISTINCT session_id)`),
    pair(range, 'page_views', Prisma.sql`coalesce(avg(duration_ms) FILTER (WHERE duration_ms > 1000), 0) / 1000`),
    pair(range, 'page_views', Prisma.sql`coalesce(sum(bytes), 0)`),
    pair(range, 'users', COUNT),
    pair(range, 'login_events', COUNT, Prisma.sql`kind = 'login'`),
    pair(range, 'search_queries', COUNT),
    pair(range, 'suggestions', COUNT),
    pair(range, 'events', COUNT, Prisma.sql`type = 'outbound'`),
    pair(range, 'events', COUNT, Prisma.sql`type = 'share'`),
    pair(range, 'error_logs', COUNT),
    pair(range, 'news_items', COUNT, Prisma.sql`TRUE`, 'first_seen_at'),
  ])
  return { views, visitors, sessions, readTime, bytes, signups, logins, searches, suggestions, outbound, shares, errors, news }
}
export type Kpis = Awaited<ReturnType<typeof getKpis>>

export async function getTotals() {
  const fiveMinutes = new Date(Date.now() - 5 * 60_000)
  const today = startOfLocalDay(0)
  const [users, usersToday, subscribers, openSuggestions, newErrors, newsTotal, liveRows] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: today } } }),
    prisma.newsletterSubscriber.count(),
    prisma.suggestion.count({ where: { status: 'new' } }),
    prisma.errorLog.count({ where: { resolved: false, createdAt: { gte: new Date(Date.now() - 86_400_000) } } }),
    prisma.newsItem.count(),
    prisma.$queryRaw<Array<{ n: number }>>(Prisma.sql`SELECT count(DISTINCT visitor_id)::int AS n FROM page_views WHERE created_at >= ${at(fiveMinutes)}`),
  ])
  return { users, usersToday, subscribers, openSuggestions, newErrors, newsTotal, liveNow: Number(liveRows[0]?.n ?? 0) }
}

export type Row = { label: string; value: number; extra?: number; sub?: string | null }

async function groupCount(range: Range, table: Table, column: string, limit = 10, where: Prisma.Sql = Prisma.sql`TRUE`, measure: Measure = 'count') {
  const col = Prisma.raw(column)
  const value = measure === 'visitors' ? Prisma.sql`count(DISTINCT visitor_id)` : Prisma.sql`count(*)`
  const rows = await prisma.$queryRaw<Array<{ label: string | null; value: number }>>(Prisma.sql`
    SELECT ${col} AS label, (${value})::int AS value FROM ${TABLES[table]}
    WHERE ${inRange(range)} AND ${where} GROUP BY 1 ORDER BY 2 DESC LIMIT ${limit}`)
  return rows.map((row) => ({ label: row.label ?? 'Unknown', value: Number(row.value) }))
}

export const getSections = (range: Range) => groupCount(range, 'page_views', 'section', 20)
export const getChannels = (range: Range) => groupCount(range, 'page_views', 'channel', 10, Prisma.sql`channel <> 'Internal'`, 'visitors')
export const getCountries = (range: Range, limit = 10) => groupCount(range, 'page_views', 'country', limit, Prisma.sql`TRUE`, 'visitors')
export const getDevices = (range: Range) => groupCount(range, 'page_views', 'device', 5, Prisma.sql`TRUE`, 'visitors')
export const getBrowsers = (range: Range) => groupCount(range, 'page_views', 'browser', 8, Prisma.sql`TRUE`, 'visitors')
export const getSystems = (range: Range) => groupCount(range, 'page_views', 'os', 8, Prisma.sql`TRUE`, 'visitors')
export const getCities = (range: Range) => groupCount(range, 'page_views', `coalesce(city || ', ' || country, country)`, 12, Prisma.sql`country IS NOT NULL`, 'visitors')
export const getReferrers = (range: Range) => groupCount(range, 'page_views', 'referrer_host', 15, Prisma.sql`referrer_host IS NOT NULL AND channel <> 'Internal'`, 'visitors')
export const getSharedLinkVisits = (range: Range) => groupCount(range, 'page_views', 'initcap(coalesce(utm_medium, \'link\'))', 10, Prisma.sql`channel = 'Shared link'`, 'visitors')
export const getShareClicks = (range: Range) => groupCount(range, 'events', 'target', 10, Prisma.sql`type = 'share'`)
export const getPublishers = (range: Range, limit = 15) => groupCount(range, 'events', 'target_host', limit, Prisma.sql`type = 'outbound'`)

export async function getTopPages(range: Range, limit = 10, where: Prisma.Sql = Prisma.sql`TRUE`) {
  return prisma.$queryRaw<Array<{ path: string; title: string | null; section: string; views: number; visitors: number; seconds: number | null }>>(Prisma.sql`
    SELECT path, max(title) AS title, max(section) AS section, count(*)::int AS views, count(DISTINCT visitor_id)::int AS visitors,
      (avg(duration_ms) FILTER (WHERE duration_ms > 1000) / 1000)::float8 AS seconds
    FROM page_views WHERE ${inRange(range)} AND ${where}
    GROUP BY path ORDER BY views DESC LIMIT ${limit}`)
}

export async function getSectionStats(range: Range) {
  return prisma.$queryRaw<Array<{ section: string; views: number; visitors: number; seconds: number | null }>>(Prisma.sql`
    SELECT section, count(*)::int AS views, count(DISTINCT visitor_id)::int AS visitors,
      (avg(duration_ms) FILTER (WHERE duration_ms > 1000) / 1000)::float8 AS seconds
    FROM page_views WHERE ${inRange(range)} GROUP BY section ORDER BY views DESC`)
}

/** For each of the busiest countries: what they read most. */
export async function getWorldInterests(range: Range, limit = 12) {
  return prisma.$queryRaw<Array<{ country: string; visitors: number; views: number; section: string; sectionViews: number; topPath: string; topTitle: string | null }>>(Prisma.sql`
    WITH v AS (SELECT * FROM page_views WHERE ${inRange(range)} AND country IS NOT NULL),
    c AS (SELECT country, count(DISTINCT visitor_id)::int AS visitors, count(*)::int AS views FROM v GROUP BY country ORDER BY visitors DESC LIMIT ${limit}),
    s AS (SELECT DISTINCT ON (country) country, section, count(*)::int AS n FROM v WHERE section NOT IN ('Home', 'Other') GROUP BY country, section ORDER BY country, n DESC),
    p AS (SELECT DISTINCT ON (country) country, path, max(title) AS title, count(*) AS n FROM v WHERE path <> '/' GROUP BY country, path ORDER BY country, n DESC)
    SELECT c.country, c.visitors, c.views, coalesce(s.section, '—') AS section, coalesce(s.n, 0)::int AS "sectionViews", coalesce(p.path, '/') AS "topPath", p.title AS "topTitle"
    FROM c LEFT JOIN s USING (country) LEFT JOIN p USING (country) ORDER BY c.visitors DESC`)
}

export async function getNewVsReturning(range: Range) {
  const [row] = await prisma.$queryRaw<Array<{ fresh: number; returning: number }>>(Prisma.sql`
    WITH visitors AS (SELECT DISTINCT visitor_id FROM page_views WHERE ${inRange(range)}),
    seen AS (SELECT DISTINCT visitor_id FROM page_views WHERE created_at < ${at(range.start)} AND visitor_id IN (SELECT visitor_id FROM visitors))
    SELECT (SELECT count(*) FROM visitors) - (SELECT count(*) FROM seen) AS fresh, (SELECT count(*) FROM seen) AS returning`)
  return { fresh: Number(row?.fresh ?? 0), returning: Number(row?.returning ?? 0) }
}

// ── Searches ────────────────────────────────────────────────────────────────

export async function getTopSearches(range: Range, limit = 25, zeroOnly = false) {
  return prisma.$queryRaw<Array<{ query: string; searches: number; people: number; results: number; last: Date }>>(Prisma.sql`
    SELECT normalized AS query, count(*)::int AS searches, count(DISTINCT visitor_id)::int AS people, round(avg(results))::int AS results, max(created_at) AS last
    FROM search_queries WHERE ${inRange(range)} ${zeroOnly ? Prisma.sql`AND results = 0` : Prisma.empty}
    GROUP BY normalized ORDER BY searches DESC, last DESC LIMIT ${limit}`)
}

// ── News & sources ──────────────────────────────────────────────────────────

export async function getFeedHealth(range: Range) {
  return prisma.$queryRaw<Array<{ source: string; section: string; pulls: number; ok: number; items: number; fresh: number; bytes: number; ms: number; last: Date; lastOk: Date | null }>>(Prisma.sql`
    SELECT source, max(section) AS section, count(*)::int AS pulls, count(*) FILTER (WHERE ok)::int AS ok,
      coalesce(sum(items), 0)::int AS items, coalesce(sum(new_items), 0)::int AS fresh, coalesce(sum(bytes), 0)::float8 AS bytes,
      round(avg(duration_ms))::int AS ms, max(created_at) AS last, max(created_at) FILTER (WHERE ok) AS "lastOk"
    FROM feed_fetches WHERE ${inRange(range)} GROUP BY source ORDER BY fresh DESC, pulls DESC`)
}

export async function getNewsRate() {
  const [row] = await prisma.$queryRaw<Array<{ hour: number; day: number }>>(Prisma.sql`
    SELECT count(*) FILTER (WHERE first_seen_at >= now() AT TIME ZONE 'UTC' - interval '1 hour')::int AS hour,
      count(*) FILTER (WHERE first_seen_at >= now() AT TIME ZONE 'UTC' - interval '1 day')::int AS day
    FROM news_items WHERE first_seen_at >= now() AT TIME ZONE 'UTC' - interval '1 day'`)
  return { hour: Number(row?.hour ?? 0), day: Number(row?.day ?? 0) }
}

export async function getNewsBySection(range: Range) {
  const rows = await prisma.$queryRaw<Array<{ label: string; value: number }>>(Prisma.sql`
    SELECT section AS label, count(*)::int AS value FROM news_items WHERE ${inRange(range, Prisma.raw('first_seen_at'))} GROUP BY 1 ORDER BY 2 DESC`)
  return rows.map((row) => ({ label: row.label, value: Number(row.value) }))
}

export async function getTopClickedStories(range: Range, limit = 12) {
  return prisma.$queryRaw<Array<{ target: string; label: string | null; host: string | null; clicks: number }>>(Prisma.sql`
    SELECT target, max(label) AS label, max(target_host) AS host, count(*)::int AS clicks FROM events
    WHERE type = 'outbound' AND ${inRange(range)} GROUP BY target ORDER BY clicks DESC LIMIT ${limit}`)
}

// ── System ──────────────────────────────────────────────────────────────────

export async function getTableSizes() {
  const rows = await prisma.$queryRaw<Array<{ name: string; rows: number; bytes: number }>>(Prisma.sql`
    SELECT relname AS name, n_live_tup::float8 AS rows, pg_total_relation_size(relid)::float8 AS bytes
    FROM pg_stat_user_tables WHERE schemaname = 'public' AND relname <> '_prisma_migrations' ORDER BY bytes DESC`)
  return rows.map((row) => ({ name: row.name, rows: Number(row.rows), bytes: Number(row.bytes) }))
}

export async function getAvgLoad(range: Range) {
  return pair(range, 'page_views', Prisma.sql`coalesce(round(avg(load_ms)), 0)`, Prisma.sql`load_ms IS NOT NULL`)
}
