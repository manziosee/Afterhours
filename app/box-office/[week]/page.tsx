import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { HubHeading } from '@/components/live/blocks'
import { WeekendList } from '@/components/live/box-office-archive'
import { BoxOfficeTable } from '@/components/live/data-tables'
import { PageShell } from '@/components/page-shell'
import { ShareBar } from '@/components/story/share-button'
import { getBoxOffice, getBoxOfficeWeekends, parseWeek } from '@/lib/live/movies'
import { absoluteUrl, site } from '@/lib/site'

type Props = { params: Promise<{ week: string }> }

export const revalidate = 86400

const weekId = (year: number, week: number) => `${year}W${String(week).padStart(2, '0')}`

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { week } = await params
  const parsed = parseWeek(week)
  if (!parsed) return {}
  const data = await getBoxOffice(3, week)
  const top = data.rows[0]
  const title = `Box office ${data.dates || `weekend ${parsed.week}, ${parsed.year}`}${top ? `: ${top.title} at #1` : ''}`
  const description = top ? `${top.title} won the ${data.dates} weekend with ${top.weekend}. The full US & Canada top 10 with totals and theaters.` : `The US & Canada box office for weekend ${parsed.week} of ${parsed.year}.`
  return { title, description, alternates: { canonical: `/box-office/${week.toUpperCase()}` }, openGraph: { title: `${title} | ${site.name}`, description, url: `/box-office/${week.toUpperCase()}` } }
}

export default async function BoxOfficeWeekPage({ params }: Props) {
  const { week } = await params
  const parsed = parseWeek(week)
  if (!parsed || parsed.week < 1 || parsed.week > 53 || parsed.year < 1980) notFound()
  const [data, weekends] = await Promise.all([getBoxOffice(10, week), getBoxOfficeWeekends(parsed.year)])
  if (!data.rows.length) notFound()
  const id = weekId(parsed.year, parsed.week)
  const index = weekends.findIndex((item) => item.week === id)
  const newer = index > 0 ? weekends[index - 1] : undefined
  const older = index >= 0 ? weekends[index + 1] : undefined
  return (
    <PageShell active="Movies" crumbs={[{ name: 'Home', href: '/' }, { name: 'Movies', href: '/category/movies' }, { name: 'Box office', href: '/box-office' }, { name: data.dates || id, href: `/box-office/${id}` }]}>
      <section className="detail-hero">
        <span className="section-kicker">WEEKEND {parsed.week} · {parsed.year}</span>
        <h1>{data.dates || id}</h1>
        <p>{data.rows[0] && <><b>{data.rows[0].title}</b> won the weekend with {data.rows[0].weekend}.</>}</p>
        <div className="week-nav">
          {older ? <Link href={`/box-office/${older.week}`} className="pill-button ghost"><ArrowLeft size={14} />{older.dates}</Link> : <span />}
          {newer ? <Link href={`/box-office/${newer.week}`} className="pill-button ghost">{newer.dates}<ArrowRight size={14} /></Link> : <Link href="/box-office" className="pill-button ghost">Latest<ArrowRight size={14} /></Link>}
        </div>
        <ShareBar url={absoluteUrl(`/box-office/${id}`)} title={data.rows[0] ? `Box office ${data.dates}: ${data.rows[0].title} #1 with ${data.rows[0].weekend}` : `Box office ${id}`} />
      </section>
      <section className="hub section-wrap"><BoxOfficeTable {...data} /></section>
      <section className="hub section-wrap">
        <HubHeading kicker={`${parsed.year} ARCHIVE`} title="Weekend by" emphasis="weekend" />
        <WeekendList weekends={weekends} current={id} />
      </section>
    </PageShell>
  )
}
