import type { Metadata } from 'next'
import { Prisma } from '@/lib/generated/prisma/client'
import { getRange } from '@/lib/admin/range'
import { getSectionStats, getTopPages, getWorldInterests, series } from '@/lib/admin/queries'
import { countryName, duration, flag, num, pct } from '@/lib/admin/format'
import { spanLabel } from '@/lib/admin/span'
import { Breakdown, Card, Empty, PageTitle, sectionColor, StatCard } from '@/components/admin/ui'
import { RangePicker } from '@/components/admin/range-picker'

export const metadata: Metadata = { title: 'What people read' }

const CATEGORY_SECTIONS = ['Movies', 'Music', 'Sport', 'Entertainment', 'Art', 'Culture', 'Money']

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const range = getRange((await searchParams).range)
  const [sections, pages, stories, world, ...sectionSeries] = await Promise.all([
    getSectionStats(range),
    getTopPages(range, 40),
    getTopPages(range, 10, Prisma.sql`path LIKE '/stories/%'`),
    getWorldInterests(range),
    ...CATEGORY_SECTIONS.map((section) => series(range, 'page_views', 'count', Prisma.sql`section = ${section}`)),
  ])
  const totalViews = sections.reduce((sum, row) => sum + row.views, 0)
  const bySection = new Map(sections.map((row) => [row.section, row]))

  return (
    <>
      <PageTitle title="What people read" description="Which sections, pages and stories people open, how long they stay, and what each country reads most." />
      <RangePicker value={range.key} span={spanLabel(range)} />

      <div className="ad-grid ad-grid-2">
        <Card title="Sections" hint="Movies, music, sport up to money">
          <Breakdown rows={CATEGORY_SECTIONS.map((section) => ({ label: section, value: bySection.get(section)?.views ?? 0 }))} colorFor={(label) => sectionColor(label)} />
        </Card>
        <Card title="Section details">
          {sections.length ? (
            <table className="ad-table">
              <thead><tr><th>Section</th><th>Views</th><th>Share</th><th>Readers</th><th>Avg. time</th></tr></thead>
              <tbody>
                {sections.map((row) => (
                  <tr key={row.section}>
                    <td><span className="ad-page"><i style={{ background: sectionColor(row.section) }} />{row.section}</span></td>
                    <td>{num(row.views)}</td><td>{pct(row.views, totalViews).toFixed(1)}%</td><td>{num(row.visitors)}</td><td>{duration(row.seconds)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <Empty>No visits recorded yet for this period.</Empty>}
        </Card>
      </div>

      <div className="ad-grid">
        {CATEGORY_SECTIONS.map((section, index) => {
          const row = bySection.get(section)
          const data = sectionSeries[index] as { current: number[]; previous: number[] }
          return <StatCard key={section} title={section} value={data.current.reduce((a, b) => a + b, 0)} previous={data.previous.reduce((a, b) => a + b, 0)} series={data} labels={range.labels} hint={row ? `${num(row.visitors)} readers · avg ${duration(row.seconds)}` : undefined} />
        })}
      </div>

      <Card title="What attracts people around the world" hint="For each country: its favourite section and most-read page">
        {world.length ? (
          <table className="ad-table">
            <thead><tr><th>Country</th><th>Readers</th><th>Views</th><th>Favourite section</th><th>Most-read page</th></tr></thead>
            <tbody>
              {world.map((row) => (
                <tr key={row.country}>
                  <td>{flag(row.country)} {countryName(row.country)}</td>
                  <td>{num(row.visitors)}</td><td>{num(row.views)}</td>
                  <td><span className="ad-page"><i style={{ background: sectionColor(row.section) }} />{row.section}</span></td>
                  <td><a className="ad-clip" href={row.topPath} target="_blank" rel="noreferrer">{row.topTitle || row.topPath}</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty>Country is filled in by Vercel once the site is live, so this shows on the deployed site.</Empty>}
      </Card>

      <div className="ad-grid ad-grid-2">
        <Card title="All pages">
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
        <Card title="Our stories">
          {stories.length ? (
            <table className="ad-table">
              <thead><tr><th>Story</th><th>Views</th><th>Avg. time</th></tr></thead>
              <tbody>
                {stories.map((page) => (
                  <tr key={page.path}>
                    <td><a href={page.path} target="_blank" rel="noreferrer" className="ad-page"><i style={{ background: sectionColor(page.section) }} />{page.title || page.path}</a></td>
                    <td>{num(page.views)}</td><td>{duration(page.seconds)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <Empty>No story has been read in this period.</Empty>}
        </Card>
      </div>
    </>
  )
}
