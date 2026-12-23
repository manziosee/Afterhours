import type { Metadata } from 'next'
import { CheckCircle2, XCircle } from 'lucide-react'
import { Prisma } from '@/lib/generated/prisma/client'
import { getRange, TIMEZONE } from '@/lib/admin/range'
import { getAvgLoad, getKpis, getTableSizes, series } from '@/lib/admin/queries'
import { bytes, num } from '@/lib/admin/format'
import { spanLabel } from '@/lib/admin/span'
import { BarList, Card, PageTitle, StatCard } from '@/components/admin/ui'
import { RangePicker } from '@/components/admin/range-picker'

export const metadata: Metadata = { title: 'Bandwidth & system' }

const TABLE_NAMES: Record<string, string> = {
  page_views: 'Page views', events: 'Clicks & shares', search_queries: 'Searches', users: 'Users', sessions: 'Sign-in sessions', login_events: 'Sign-in activity',
  suggestions: 'Suggestions', error_logs: 'Errors', feed_fetches: 'Feed pulls', news_items: 'Headlines', newsletter_subscribers: 'Newsletter',
}

export default async function SystemPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const range = getRange((await searchParams).range)
  const [kpis, served, fetched, load, loadSeries, tables] = await Promise.all([
    getKpis(range),
    series(range, 'page_views', 'bytes'),
    series(range, 'feed_fetches', 'bytes'),
    getAvgLoad(range),
    series(range, 'page_views', 'count', Prisma.sql`load_ms IS NOT NULL`),
    getTableSizes(),
  ])
  const fetchedTotal = fetched.current.reduce((a, b) => a + b, 0)
  const dbTotal = tables.reduce((sum, table) => sum + table.bytes, 0)
  const checks = [
    { ok: Boolean(process.env.DATABASE_URL), label: 'Database connected', note: 'DATABASE_URL' },
    { ok: Boolean(process.env.ADMIN_EMAILS), label: 'Admin emails set', note: 'ADMIN_EMAILS' },
    { ok: Boolean(process.env.CRON_SECRET), label: 'Daily clean-up protected', note: 'CRON_SECRET' },
    { ok: Boolean(process.env.TMDB_API_KEY), label: 'Upcoming films (TMDB)', note: 'TMDB_API_KEY, optional' },
    { ok: true, label: `Dashboard timezone: ${TIMEZONE}`, note: 'ADMIN_TIMEZONE' },
    { ok: Boolean(process.env.VERCEL), label: process.env.VERCEL ? `Running on Vercel (${process.env.VERCEL_ENV})` : 'Running locally', note: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? '' },
  ]

  return (
    <>
      <PageTitle title="Bandwidth & system" description="Data sent to readers, data pulled from news sources, page speed and database size." />
      <RangePicker value={range.key} span={spanLabel(range)} />

      <div className="ad-grid">
        <StatCard title="Data served to readers" hint="What browsers actually downloaded from the site (cached files count as zero)" value={kpis.bytes.current} previous={kpis.bytes.previous} display={bytes(kpis.bytes.current)} series={served} labels={range.labels} format="bytes" />
        <StatCard title="Data pulled from sources" hint="News feeds downloaded by the server" value={fetchedTotal} previous={fetched.previous.reduce((a, b) => a + b, 0)} display={bytes(fetchedTotal)} series={fetched} labels={range.labels} format="bytes" />
        <Card title="Speed & usage">
          <dl className="ad-glance">
            <div><dt>Average page load</dt><dd>{load.current ? `${(load.current / 1000).toFixed(2)} s` : '—'}</dd></div>
            <div><dt>Pages measured</dt><dd>{num(loadSeries.current.reduce((a, b) => a + b, 0))}</dd></div>
            <div><dt>Data per page view</dt><dd>{kpis.views.current ? bytes(kpis.bytes.current / kpis.views.current) : '—'}</dd></div>
            <div><dt>Database size</dt><dd>{bytes(dbTotal)}</dd></div>
          </dl>
        </Card>
      </div>

      <div className="ad-grid ad-grid-2">
        <Card title="Database tables">
          <BarList rows={tables.map((table) => ({ key: table.name, label: TABLE_NAMES[table.name] ?? table.name, value: table.bytes, sub: `${num(table.rows)} rows` }))} format={bytes} />
        </Card>
        <Card title="Setup">
          <ul className="ad-checks">
            {checks.map((check) => (
              <li key={check.label}>
                {check.ok ? <CheckCircle2 size={16} className="is-ok" /> : <XCircle size={16} className="is-bad" />}
                <span>{check.label}</span>
                <code>{check.note}</code>
              </li>
            ))}
          </ul>
          <p className="ad-muted">Old feed pulls (30 days), fixed errors (30 days), sign-in sessions that have expired and page views older than 13 months are removed every night.</p>
        </Card>
      </div>
    </>
  )
}
