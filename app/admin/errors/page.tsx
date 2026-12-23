import type { Metadata } from 'next'
import Link from 'next/link'
import { getRange } from '@/lib/admin/range'
import { series } from '@/lib/admin/queries'
import { dateTime, num, timeAgo } from '@/lib/admin/format'
import { spanLabel } from '@/lib/admin/span'
import { prisma } from '@/lib/db'
import { clearResolvedErrors, resolveErrors } from '@/lib/actions/admin'
import { Card, Empty, PageTitle, StatCard } from '@/components/admin/ui'
import { RangePicker } from '@/components/admin/range-picker'

export const metadata: Metadata = { title: 'Errors' }

const SOURCES = { all: 'All', server: 'Server', api: 'Backend', client: 'Browser', feed: 'News & data sources' } as const

export default async function ErrorsPage({ searchParams }: { searchParams: Promise<{ range?: string; source?: string; show?: string }> }) {
  const params = await searchParams
  const range = getRange(params.range)
  const source = params.source && params.source in SOURCES ? params.source : 'all'
  const showResolved = params.show === 'resolved'
  const where = { createdAt: { gte: range.start, lt: range.end }, resolved: showResolved, ...(source !== 'all' ? { source } : {}) }
  const [errorSeries, groups, latest, bySource] = await Promise.all([
    series(range, 'error_logs'),
    prisma.errorLog.groupBy({ by: ['source', 'message'], where, _count: { _all: true }, _max: { createdAt: true }, orderBy: { _max: { createdAt: 'desc' } }, take: 60 }),
    prisma.errorLog.findMany({ where, orderBy: { createdAt: 'desc' }, take: 300 }),
    prisma.errorLog.groupBy({ by: ['source'], where: { createdAt: { gte: range.start, lt: range.end }, resolved: false }, _count: { _all: true } }),
  ])
  const total = errorSeries.current.reduce((a, b) => a + b, 0)
  const link = (changes: Record<string, string | undefined>) => `/admin/errors?${new URLSearchParams(Object.entries({ range: range.key, source, show: showResolved ? 'resolved' : undefined, ...changes }).filter(([, value]) => value) as [string, string][])}`

  return (
    <>
      <PageTitle title="Errors" description="Anything that failed: server crashes, backend problems, browser errors and news or data sources that didn't answer.">
        {showResolved && <form action={clearResolvedErrors}><button className="ad-button" type="submit">Delete all fixed errors</button></form>}
      </PageTitle>
      <RangePicker value={range.key} span={spanLabel(range)} />

      <div className="ad-grid ad-grid-2">
        <StatCard title="Errors" value={total} previous={errorSeries.previous.reduce((a, b) => a + b, 0)} series={errorSeries} labels={range.labels} invert />
        <Card title="Still open, by type">
          <dl className="ad-glance">
            {Object.entries(SOURCES).filter(([key]) => key !== 'all').map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{num(bySource.find((row) => row.source === key)?._count._all ?? 0)}</dd></div>)}
          </dl>
        </Card>
      </div>

      <div className="ad-tabs ad-tabs-lg">
        {Object.entries(SOURCES).map(([key, label]) => <Link key={key} href={link({ source: key })} className={source === key ? 'is-active' : ''}>{label}</Link>)}
        <span className="ad-tabs-gap" />
        <Link href={link({ show: undefined })} className={!showResolved ? 'is-active' : ''}>Open</Link>
        <Link href={link({ show: 'resolved' })} className={showResolved ? 'is-active' : ''}>Fixed</Link>
      </div>

      {groups.length ? (
        <div className="ad-errors">
          {groups.map((group) => {
            const samples = latest.filter((error) => error.message === group.message && error.source === group.source).slice(0, 3)
            return (
              <Card key={`${group.source}|${group.message}`}>
                <div className="ad-error-head">
                  <span className={`ad-tag is-${group.source}`}>{SOURCES[group.source as keyof typeof SOURCES] ?? group.source}</span>
                  <b>{group.message}</b>
                  <small>{num(group._count._all)}× · last {timeAgo(group._max.createdAt)}</small>
                  {!showResolved && (
                    <form action={resolveErrors}>
                      <input type="hidden" name="message" value={group.message} />
                      <input type="hidden" name="source" value={group.source} />
                      <button className="ad-button" type="submit">Mark fixed</button>
                    </form>
                  )}
                </div>
                {samples.map((sample) => (
                  <details key={sample.id} className="ad-error-detail">
                    <summary>{dateTime(sample.createdAt)} · {sample.path ?? 'unknown place'}{sample.digest ? ` · digest ${sample.digest}` : ''}</summary>
                    {sample.detail ? <pre>{sample.detail}</pre> : <p className="ad-muted">No more detail was recorded.</p>}
                  </details>
                ))}
              </Card>
            )
          })}
        </div>
      ) : <Card><Empty>{showResolved ? 'No fixed errors in this period.' : 'Nothing has failed in this period. 🎉'}</Empty></Card>}
    </>
  )
}
