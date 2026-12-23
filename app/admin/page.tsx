import Link from 'next/link'
import { Radio } from 'lucide-react'
import { getRange, TIMEZONE } from '@/lib/admin/range'
import { getChannels, getCountries, getKpis, getSections, getTopPages, getTotals, series } from '@/lib/admin/queries'
import { bytes, countryName, duration, flag, num, timeAgo } from '@/lib/admin/format'
import { prisma } from '@/lib/db'
import { BarList, Breakdown, Card, Delta, Empty, sectionColor, StatCard } from '@/components/admin/ui'
import { LineChart } from '@/components/admin/line-chart'
import { RangePicker } from '@/components/admin/range-picker'
import { spanLabel } from '@/lib/admin/span'

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const range = getRange((await searchParams).range)
  const today = getRange('today')
  const [totals, todayViews, todayKpis, kpis, viewSeries, visitorSeries, signupSeries, searchSeries, sections, pages, countries, channels, recentUsers, recentErrors] = await Promise.all([
    getTotals(),
    series(today, 'page_views', 'visitors'),
    getKpis(today),
    getKpis(range),
    series(range, 'page_views'),
    series(range, 'page_views', 'visitors'),
    series(range, 'users'),
    series(range, 'search_queries'),
    getSections(range),
    getTopPages(range, 8),
    getCountries(range, 8),
    getChannels(range),
    prisma.user.findMany({ orderBy: { createdAt: 'desc' }, take: 5, select: { id: true, name: true, email: true, country: true, createdAt: true } }),
    prisma.errorLog.groupBy({ by: ['source', 'message'], where: { resolved: false }, _count: { _all: true }, _max: { createdAt: true }, orderBy: { _max: { createdAt: 'desc' } }, take: 5 }),
  ])

  const sectionRows = [...sections].sort((a, b) => sectionOrder(a.label) - sectionOrder(b.label))

  return (
    <>
      <div className="ad-title">
        <h1>Today</h1>
        <span className="ad-live"><Radio size={14} /> <b>{num(totals.liveNow)}</b> reading right now</span>
      </div>

      <div className="ad-hero">
        <div className="ad-hero-chart">
          <div className="ad-hero-nums">
            <div>
              <span className="ad-label">Visitors today <Delta current={todayKpis.visitors.current} previous={todayKpis.visitors.previous} /></span>
              <strong>{num(todayKpis.visitors.current)}</strong>
              <small>{num(todayKpis.views.current)} pages read · {TIMEZONE.replace('_', ' ')} time</small>
            </div>
            <div className="is-muted">
              <span className="ad-label">Yesterday, same time</span>
              <strong>{num(todayKpis.visitors.previous)}</strong>
              <small>{num(todayKpis.views.previous)} pages read</small>
            </div>
          </div>
          <LineChart current={todayViews.current} previous={todayViews.previous} labels={today.labels} height={220} currentName="Today" previousName="Yesterday" />
        </div>
        <div className="ad-hero-side">
          <div>
            <span className="ad-label">Registered users <Link className="ad-link" href="/admin/users">View</Link></span>
            <strong>{num(totals.users)}</strong>
            <small>{totals.usersToday ? `+${num(totals.usersToday)} joined today` : 'No new sign-ups today yet'}</small>
          </div>
          <div>
            <span className="ad-label">Suggestions waiting <Link className="ad-link" href="/admin/suggestions">View</Link></span>
            <strong>{num(totals.openSuggestions)}</strong>
            <small>{num(totals.subscribers)} newsletter subscribers</small>
          </div>
          <div>
            <span className="ad-label">Headlines collected <Link className="ad-link" href="/admin/news">View</Link></span>
            <strong>{num(totals.newsTotal)}</strong>
            <small>{num(todayKpis.news.current)} new today · {totals.newErrors} errors in 24h</small>
          </div>
        </div>
      </div>

      <div className="ad-title ad-subtitle"><h2>Stats</h2></div>
      <RangePicker value={range.key} span={spanLabel(range)} />

      <div className="ad-grid">
        <StatCard title="Page views" hint="Every page opened on the site" value={kpis.views.current} previous={kpis.views.previous} series={viewSeries} labels={range.labels} href="/admin/content" />
        <StatCard title="Visitors" hint="Different people (browsers) who visited" value={kpis.visitors.current} previous={kpis.visitors.previous} series={visitorSeries} labels={range.labels} href="/admin/audience" />
        <Card title="What people read" hint="Page views per section" action={<Link className="ad-link" href="/admin/content">View</Link>}>
          <Breakdown rows={sectionRows} colorFor={(label) => sectionColor(label)} />
        </Card>
        <StatCard title="New sign-ups" value={kpis.signups.current} previous={kpis.signups.previous} series={signupSeries} labels={range.labels} href="/admin/users" />
        <StatCard title="Searches" value={kpis.searches.current} previous={kpis.searches.previous} series={searchSeries} labels={range.labels} href="/admin/searches" />
        <Card title="At a glance">
          <dl className="ad-glance">
            <div><dt>Average reading time</dt><dd>{duration(kpis.readTime.current)} <Delta current={kpis.readTime.current} previous={kpis.readTime.previous} format={(value) => duration(value)} /></dd></div>
            <div><dt>Sign-ins</dt><dd>{num(kpis.logins.current)} <Delta current={kpis.logins.current} previous={kpis.logins.previous} /></dd></div>
            <div><dt>Links shared</dt><dd>{num(kpis.shares.current)} <Delta current={kpis.shares.current} previous={kpis.shares.previous} /></dd></div>
            <div><dt>Clicks to publishers</dt><dd>{num(kpis.outbound.current)} <Delta current={kpis.outbound.current} previous={kpis.outbound.previous} /></dd></div>
            <div><dt>Data served to readers</dt><dd>{bytes(kpis.bytes.current)} <Delta current={kpis.bytes.current} previous={kpis.bytes.previous} format={bytes} /></dd></div>
            <div><dt>Errors</dt><dd>{num(kpis.errors.current)} <Delta current={kpis.errors.current} previous={kpis.errors.previous} invert /></dd></div>
          </dl>
        </Card>
      </div>

      <div className="ad-grid ad-grid-2">
        <Card title="Most read pages" action={<Link className="ad-link" href="/admin/content">All pages</Link>}>
          {pages.length ? (
            <table className="ad-table">
              <thead><tr><th>Page</th><th>Views</th><th>Readers</th><th>Avg. time</th></tr></thead>
              <tbody>
                {pages.map((page) => (
                  <tr key={page.path}>
                    <td><a href={page.path} target="_blank" rel="noreferrer" className="ad-page"><i style={{ background: sectionColor(page.section) }} /><span>{page.title || page.path}<small>{page.path}</small></span></a></td>
                    <td>{num(page.views)}</td><td>{num(page.visitors)}</td><td>{duration(page.seconds)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <Empty>No visits recorded yet for this period.</Empty>}
        </Card>
        <Card title="Where readers are" action={<Link className="ad-link" href="/admin/audience">View</Link>}>
          <BarList rows={countries.map((row) => ({ key: row.label, label: <>{flag(row.label)} {countryName(row.label)}</>, value: row.value }))} unit="visitors" />
        </Card>
      </div>

      <div className="ad-grid">
        <Card title="How people found us" hint="Visitors by where they came from" action={<Link className="ad-link" href="/admin/audience">View</Link>}>
          <Breakdown rows={channels} />
        </Card>
        <Card title="Newest members" action={<Link className="ad-link" href="/admin/users">View</Link>}>
          {recentUsers.length ? (
            <ul className="ad-list">
              {recentUsers.map((user) => <li key={user.id}><span className="ad-avatar">{user.name.charAt(0).toUpperCase()}</span><span><b>{user.name}</b><small>{user.email}</small></span><small>{flag(user.country)} {timeAgo(user.createdAt)}</small></li>)}
            </ul>
          ) : <Empty>No one has joined yet. Share the <Link href="/join">join page</Link>.</Empty>}
        </Card>
        <Card title="Latest problems" action={<Link className="ad-link" href="/admin/errors">View</Link>}>
          {recentErrors.length ? (
            <ul className="ad-problems">
              {recentErrors.map((error) => (
                <li key={`${error.source}|${error.message}`}>
                  <span className={`ad-tag is-${error.source}`}>{SOURCE_LABEL[error.source] ?? error.source}</span>
                  <div>
                    <Link href={`/admin/errors?source=${error.source}`} className="ad-problem-text" title={error.message}>{error.message}</Link>
                    <small>{error._count._all > 1 ? `${num(error._count._all)} times · ` : ''}last {timeAgo(error._max.createdAt)}</small>
                  </div>
                </li>
              ))}
            </ul>
          ) : <Empty>Nothing has failed. 🎉</Empty>}
        </Card>
      </div>
    </>
  )
}

const SOURCE_LABEL: Record<string, string> = { server: 'Server', api: 'Backend', client: 'Browser', feed: 'Source' }
const ORDER = ['Movies', 'Music', 'Sport', 'Entertainment', 'Art', 'Culture', 'Money', 'Home', 'Search', 'Play', 'Other']
const sectionOrder = (label: string) => (ORDER.indexOf(label) + 1 || 99)
