import type { Metadata } from 'next'
import { Prisma } from '@/lib/generated/prisma/client'
import { getRange } from '@/lib/admin/range'
import { getBrowsers, getChannels, getCities, getCountries, getDevices, getKpis, getNewVsReturning, getReferrers, getShareClicks, getSharedLinkVisits, getSystems, series } from '@/lib/admin/queries'
import { countryName, flag, num } from '@/lib/admin/format'
import { socialNetwork } from '@/lib/analytics/classify'
import { spanLabel } from '@/lib/admin/span'
import { prisma } from '@/lib/db'
import { BarList, Breakdown, Card, Empty, PageTitle, StatCard } from '@/components/admin/ui'
import { RangePicker } from '@/components/admin/range-picker'
import { dateTime } from '@/lib/admin/format'

export const metadata: Metadata = { title: 'Audience & shares' }

export default async function AudiencePage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const range = getRange((await searchParams).range)
  const [kpis, visitorSeries, sharedSeries, countries, cities, devices, browsers, systems, channels, referrers, sharedVisits, shareClicks, freshness, recentShares] = await Promise.all([
    getKpis(range),
    series(range, 'page_views', 'visitors'),
    series(range, 'page_views', 'visitors', Prisma.sql`channel IN ('Shared link', 'Social')`),
    getCountries(range, 20),
    getCities(range),
    getDevices(range),
    getBrowsers(range),
    getSystems(range),
    getChannels(range),
    getReferrers(range),
    getSharedLinkVisits(range),
    getShareClicks(range),
    getNewVsReturning(range),
    prisma.pageView.findMany({ where: { channel: { in: ['Shared link', 'Social'] }, createdAt: { gte: range.start, lt: range.end } }, orderBy: { createdAt: 'desc' }, take: 12, select: { id: true, path: true, title: true, referrerHost: true, utmMedium: true, country: true, createdAt: true } }),
  ])
  const sharedTotal = sharedSeries.current.reduce((a, b) => a + b, 0)
  const sharedPrev = sharedSeries.previous.reduce((a, b) => a + b, 0)
  const social = referrers.filter((row) => socialNetwork(row.label))

  return (
    <>
      <PageTitle title="Audience & shares" description="Where readers are, what they use, how they found the site, and who is sharing our links." />
      <RangePicker value={range.key} span={spanLabel(range)} />

      <div className="ad-grid">
        <StatCard title="Visitors" value={kpis.visitors.current} previous={kpis.visitors.previous} series={visitorSeries} labels={range.labels} />
        <StatCard title="Visits from shared links & social" hint="People who arrived from a link someone shared (WhatsApp, X, Facebook, Telegram, copied links) or a social network" value={sharedTotal} previous={sharedPrev} series={sharedSeries} labels={range.labels} />
        <Card title="New or returning">
          <Breakdown rows={[{ label: 'New visitors', value: freshness.fresh }, { label: 'Came back', value: freshness.returning }]} />
          <dl className="ad-glance">
            <div><dt>Visits (sessions)</dt><dd>{num(kpis.sessions.current)}</dd></div>
            <div><dt>Pages per visit</dt><dd>{kpis.sessions.current ? (kpis.views.current / kpis.sessions.current).toFixed(1) : '—'}</dd></div>
          </dl>
        </Card>
      </div>

      <div className="ad-grid">
        <Card title="Shares from our share buttons" hint="Clicks on WhatsApp, X, Facebook, Telegram and Copy link under stories">
          <BarList rows={shareClicks} unit="shares" empty="No one has used a share button in this period." />
        </Card>
        <Card title="Visits from shared links" hint="People who opened a link shared with our share buttons, by app">
          <BarList rows={sharedVisits} unit="visitors" empty="No visits from shared links yet." />
        </Card>
        <Card title="Social networks" hint="Visitors who came from a social app or site">
          <BarList rows={social.map((row) => ({ ...row, label: socialNetwork(row.label) ?? row.label, sub: row.label, key: row.label }))} unit="visitors" empty="No visits from social networks yet." />
        </Card>
      </div>

      <Card title="Latest visits from shared links">
        {recentShares.length ? (
          <table className="ad-table">
            <thead><tr><th>When</th><th>Page</th><th>From</th><th>Country</th></tr></thead>
            <tbody>
              {recentShares.map((visit) => (
                <tr key={visit.id}>
                  <td>{dateTime(visit.createdAt)}</td>
                  <td><a className="ad-clip" href={visit.path} target="_blank" rel="noreferrer">{visit.title || visit.path}</a></td>
                  <td>{socialNetwork(visit.referrerHost) ?? (visit.utmMedium ? `Shared (${visit.utmMedium})` : visit.referrerHost ?? '—')}</td>
                  <td>{flag(visit.country)} {countryName(visit.country)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty>When someone opens a link to the site from WhatsApp, X, Facebook or another app, it shows here.</Empty>}
      </Card>

      <div className="ad-grid ad-grid-2">
        <Card title="How people found us"><Breakdown rows={channels} /></Card>
        <Card title="Websites sending visitors"><BarList rows={referrers} unit="visitors" empty="No visits from other websites yet." /></Card>
      </div>

      <div className="ad-grid ad-grid-2">
        <Card title="Countries"><BarList rows={countries.map((row) => ({ key: row.label, label: <>{flag(row.label)} {countryName(row.label)}</>, value: row.value }))} unit="visitors" /></Card>
        <Card title="Cities"><BarList rows={cities} unit="visitors" empty="Cities are filled in by Vercel on the live site." /></Card>
      </div>

      <div className="ad-grid">
        <Card title="Devices"><Breakdown rows={devices} /></Card>
        <Card title="Browsers"><BarList rows={browsers} unit="visitors" /></Card>
        <Card title="Operating systems"><BarList rows={systems} unit="visitors" /></Card>
      </div>
    </>
  )
}
