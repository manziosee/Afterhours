import type { Metadata } from 'next'
import { getRange } from '@/lib/admin/range'
import { getFeedHealth, getKpis, getNewsBySection, getNewsRate, getPublishers, getTopClickedStories, series } from '@/lib/admin/queries'
import { bytes, dateTime, num, pct, timeAgo } from '@/lib/admin/format'
import { spanLabel } from '@/lib/admin/span'
import { prisma } from '@/lib/db'
import { BarList, Breakdown, Card, Empty, PageTitle, sectionColor, StatCard } from '@/components/admin/ui'
import { RangePicker } from '@/components/admin/range-picker'

export const metadata: Metadata = { title: 'News & sources' }

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const range = getRange((await searchParams).range)
  const [kpis, newsSeries, fetchBytes, rate, health, bySection, publishers, clicked, latest] = await Promise.all([
    getKpis(range),
    series(range, 'news_items', 'count', undefined, 'first_seen_at'),
    series(range, 'feed_fetches', 'bytes'),
    getNewsRate(),
    getFeedHealth(range),
    getNewsBySection(range),
    getPublishers(range),
    getTopClickedStories(range),
    prisma.newsItem.findMany({ orderBy: { firstSeenAt: 'desc' }, take: 25 }),
  ])
  const downloaded = fetchBytes.current.reduce((a, b) => a + b, 0)
  const downloadedPrev = fetchBytes.previous.reduce((a, b) => a + b, 0)

  return (
    <>
      <PageTitle title="News & sources" description="Headlines the site pulls in from publishers, how healthy each feed is, and which publishers our readers click through to." />
      <RangePicker value={range.key} span={spanLabel(range)} />

      <div className="ad-grid">
        <StatCard title="New headlines" hint="Headlines seen for the first time" value={kpis.news.current} previous={kpis.news.previous} series={newsSeries} labels={range.labels} />
        <Card title="Right now">
          <dl className="ad-glance">
            <div><dt>New in the last hour</dt><dd>{num(rate.hour)}</dd></div>
            <div><dt>Per minute (last hour)</dt><dd>{(rate.hour / 60).toFixed(2)}</dd></div>
            <div><dt>New in the last 24 hours</dt><dd>{num(rate.day)}</dd></div>
            <div><dt>Sources in this period</dt><dd>{num(health.length)}</dd></div>
          </dl>
        </Card>
        <StatCard title="Data downloaded from feeds" value={downloaded} previous={downloadedPrev} display={bytes(downloaded)} series={fetchBytes} labels={range.labels} format="bytes" />
      </div>

      <div className="ad-grid ad-grid-2">
        <Card title="New headlines by section"><Breakdown rows={bySection} colorFor={(label) => sectionColor(label)} /></Card>
        <Card title="Publishers our readers visit" hint="Clicks from our pages out to each publisher's site">
          <BarList rows={publishers} unit="clicks" empty="No one has clicked through to a publisher in this period." />
        </Card>
      </div>

      <Card title="Feed health" hint="Each publisher feed the site reads. A feed is pulled again whenever a page using it refreshes.">
        {health.length ? (
          <table className="ad-table">
            <thead><tr><th>Source</th><th>Section</th><th>Pulls</th><th>Success</th><th>Headlines</th><th>New</th><th>Data</th><th>Avg. speed</th><th>Last pull</th></tr></thead>
            <tbody>
              {health.map((row) => {
                const success = pct(row.ok, row.pulls)
                return (
                  <tr key={row.source}>
                    <td><b>{row.source}</b></td>
                    <td><span className="ad-page"><i style={{ background: sectionColor(row.section) }} />{row.section}</span></td>
                    <td>{num(row.pulls)}</td>
                    <td><span className={`ad-tag ${success >= 95 ? 'is-ok' : success >= 70 ? 'is-warn' : 'is-failed'}`}>{success.toFixed(0)}%</span></td>
                    <td>{num(row.items)}</td><td>{num(row.fresh)}</td><td>{bytes(row.bytes)}</td><td>{num(row.ms)} ms</td>
                    <td title={row.lastOk ? `Last success ${dateTime(row.lastOk)}` : 'Never succeeded in this period'}>{timeAgo(row.last)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : <Empty>Feeds are recorded as visitors open pages. Open a few section pages and come back.</Empty>}
      </Card>

      <div className="ad-grid ad-grid-2">
        <Card title="Most-clicked headlines">
          {clicked.length ? (
            <ul className="ad-list">
              {clicked.map((row) => <li key={row.target}><span className="ad-tag">{num(row.clicks)}</span><span><a href={row.target} target="_blank" rel="noreferrer"><b className="ad-clip">{row.label || row.target}</b></a><small>{row.host}</small></span></li>)}
            </ul>
          ) : <Empty>No clicks yet.</Empty>}
        </Card>
        <Card title="Latest headlines collected">
          {latest.length ? (
            <ul className="ad-list">
              {latest.map((item) => <li key={item.id}><i className="ad-dot" style={{ background: sectionColor(item.section) }} /><span><a href={item.link} target="_blank" rel="noreferrer"><b className="ad-clip">{item.title}</b></a><small>{item.source} · {item.section}</small></span><small>{timeAgo(item.firstSeenAt)}</small></li>)}
            </ul>
          ) : <Empty>No headlines collected yet.</Empty>}
        </Card>
      </div>
    </>
  )
}
