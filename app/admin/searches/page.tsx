import type { Metadata } from 'next'
import { getRange } from '@/lib/admin/range'
import { getKpis, getTopSearches, series } from '@/lib/admin/queries'
import { countryName, dateTime, flag, num, timeAgo } from '@/lib/admin/format'
import { spanLabel } from '@/lib/admin/span'
import { prisma } from '@/lib/db'
import { BarList, Card, Empty, PageTitle, StatCard } from '@/components/admin/ui'
import { RangePicker } from '@/components/admin/range-picker'

export const metadata: Metadata = { title: 'Searches' }

export default async function SearchesPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const range = getRange((await searchParams).range)
  const [kpis, searchSeries, top, missing, recent] = await Promise.all([
    getKpis(range),
    series(range, 'search_queries'),
    getTopSearches(range, 30),
    getTopSearches(range, 15, true),
    prisma.searchQuery.findMany({ where: { createdAt: { gte: range.start, lt: range.end } }, orderBy: { createdAt: 'desc' }, take: 40 }),
  ])

  return (
    <>
      <PageTitle title="Searches" description="What people type into search — the best guide to what to cover next." />
      <RangePicker value={range.key} span={spanLabel(range)} />

      <div className="ad-grid ad-grid-2">
        <StatCard title="Searches" value={kpis.searches.current} previous={kpis.searches.previous} series={searchSeries} labels={range.labels} />
        <Card title="Found nothing" hint="Searches that returned no results: ideas for new pages and stories">
          <BarList rows={missing.map((row) => ({ label: row.query, value: row.searches, sub: `${row.people} people` }))} unit="searches" empty="Every search found something. 👌" />
        </Card>
      </div>

      <div className="ad-grid ad-grid-2">
        <Card title="Top searches">
          {top.length ? (
            <table className="ad-table">
              <thead><tr><th>Search</th><th>Times</th><th>People</th><th>Results</th><th>Last</th></tr></thead>
              <tbody>
                {top.map((row) => (
                  <tr key={row.query}>
                    <td><a href={`/search?q=${encodeURIComponent(row.query)}`} target="_blank" rel="noreferrer"><b>{row.query}</b></a></td>
                    <td>{num(row.searches)}</td><td>{num(row.people)}</td><td>{row.results ? num(row.results) : <span className="ad-tag is-failed">none</span>}</td><td>{timeAgo(row.last)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <Empty>No one has searched in this period.</Empty>}
        </Card>
        <Card title="Latest searches">
          {recent.length ? (
            <ul className="ad-list">
              {recent.map((row) => <li key={row.id}><span className="ad-tag">{flag(row.country)}</span><span><b>{row.query}</b><small>{row.results} results · {countryName(row.country)}</small></span><small>{dateTime(row.createdAt)}</small></li>)}
            </ul>
          ) : <Empty>No one has searched in this period.</Empty>}
        </Card>
      </div>
    </>
  )
}
