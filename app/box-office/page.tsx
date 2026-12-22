import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { HubHeading } from '@/components/live/blocks'
import { WeekendList } from '@/components/live/box-office-archive'
import { BoxOfficeTable } from '@/components/live/data-tables'
import { PageShell } from '@/components/page-shell'
import { ShareBar } from '@/components/story/share-button'
import { getBoxOffice, getBoxOfficeWeekends, parseWeek } from '@/lib/live/movies'
import { absoluteUrl, site } from '@/lib/site'

export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const data = await getBoxOffice(3)
  const top = data.rows[0]
  const title = 'Weekend box office — this week’s top 10 films'
  const description = top ? `${top.title} leads the US & Canada box office with ${top.weekend} (${data.dates}). Full top 10, totals, theaters and every weekend of the year.` : 'The weekend box office top 10 for the US & Canada.'
  return { title, description, alternates: { canonical: '/box-office' }, openGraph: { title: `${title} | ${site.name}`, description, url: '/box-office' } }
}

export default async function BoxOfficePage() {
  const latest = await getBoxOffice(10)
  const year = parseWeek(latest.week)?.year ?? new Date().getUTCFullYear()
  const weekends = await getBoxOfficeWeekends(year)
  return (
    <PageShell active="Movies" crumbs={[{ name: 'Home', href: '/' }, { name: 'Movies', href: '/category/movies' }, { name: 'Box office', href: '/box-office' }]}>
      <section className="detail-hero">
        <span className="section-kicker"><i className="pulse-dot" />US & CANADA · {latest.dates.toUpperCase()}</span>
        <h1>Box <em>office</em></h1>
        <p>{latest.rows[0] ? <><b>{latest.rows[0].title}</b> is #1 with {latest.rows[0].weekend}. </> : null}The weekend top 10, updated every Sunday and Monday — plus every weekend of {year}.</p>
        <ShareBar url={absoluteUrl('/box-office')} title={latest.rows[0] ? `#1 at the box office: ${latest.rows[0].title} (${latest.rows[0].weekend})` : 'Weekend box office'} />
      </section>
      <section className="hub section-wrap">
        <BoxOfficeTable {...latest} />
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker={`${year} ARCHIVE`} title="Weekend by" emphasis="weekend" note={`Every weekend of ${year} and the film that won it.`} />
        <WeekendList weekends={weekends} current={latest.week} />
        <p className="more-row"><Link className="pill-button" href={`/year/${year}`}>{year} in review: the year&apos;s biggest films <ArrowUpRight size={14} /></Link></p>
      </section>
    </PageShell>
  )
}
