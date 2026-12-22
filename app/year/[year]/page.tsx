import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowUpRight } from 'lucide-react'
import { HubHeading } from '@/components/live/blocks'
import { PageShell } from '@/components/page-shell'
import { ShareBar } from '@/components/story/share-button'
import { getBoxOfficeWeekends, getYearBoxOffice } from '@/lib/live/movies'
import { getMonthlyMostRead } from '@/lib/live/review'
import { absoluteUrl, site } from '@/lib/site'

type Props = { params: Promise<{ year: string }> }

export const revalidate = 21600

const valid = (year: number) => Number.isInteger(year) && year >= 2016 && year <= new Date().getUTCFullYear()
const dollars = (value: string) => Number(value.replace(/[^0-9]/g, '')) || 0

export function generateStaticParams() {
  return [{ year: String(new Date().getUTCFullYear()) }]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const year = Number((await params).year)
  if (!valid(year)) return {}
  const films = await getYearBoxOffice(year, 3)
  const title = `${year} in review — the year's biggest films & most-read stories`
  const description = `${year} in numbers: ${films[0] ? `${films[0].title} was the year's biggest film with ${films[0].gross}. ` : ''}The top 20 films at the box office, the biggest weekends and what the world read each month.`
  return { title, description, alternates: { canonical: `/year/${year}` }, openGraph: { title: `${title} | ${site.name}`, description, url: `/year/${year}` } }
}

export default async function YearPage({ params }: Props) {
  const year = Number((await params).year)
  if (!valid(year)) notFound()
  const [films, weekends, months] = await Promise.all([getYearBoxOffice(year, 20), getBoxOfficeWeekends(year), getMonthlyMostRead(year)])
  const biggestWeekends = [...weekends].sort((a, b) => dollars(b.topTen) - dollars(a.topTen)).slice(0, 5)
  const total = films.reduce((sum, film) => sum + dollars(film.gross), 0)
  const current = year === new Date().getUTCFullYear()

  return (
    <PageShell crumbs={[{ name: 'Home', href: '/' }, { name: `${year} in review`, href: `/year/${year}` }]}>
      <section className="detail-hero">
        <span className="section-kicker"><i className="pulse-dot" />{current ? 'THE YEAR SO FAR' : 'YEAR IN REVIEW'}</span>
        <h1>{year} <em>in review</em></h1>
        <p>{films[0] ? <><b>{films[0].title}</b> ruled the box office with {films[0].gross}. </> : null}The films that filled cinemas, the weekends that broke records and the stories the world couldn&apos;t stop reading.</p>
        <div className="league-switch">{[year - 1, year - 2].filter(valid).map((other) => <Link key={other} href={`/year/${other}`}>{other}</Link>)}{!current && <Link href={`/year/${new Date().getUTCFullYear()}`}>{new Date().getUTCFullYear()}</Link>}</div>
        <ShareBar url={absoluteUrl(`/year/${year}`)} title={`${year} in review: the year's biggest films & stories`} />
      </section>

      {films.length > 0 && (
        <section className="hub section-wrap">
          <HubHeading kicker="BOX OFFICE" title={`The films of`} emphasis={String(year)} note={`Top ${films.length} films at the US & Canada box office — ${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(total)} between them.`} />
          <ol className="year-films">
            {films.map((film) => (
              <li key={film.rank} className={film.rank <= 3 ? `podium-${film.rank}` : ''}>
                <span className="font-mono">{film.rank}</span>
                <a href={film.link} target="_blank" rel="noopener noreferrer"><strong>{film.title}</strong><small>{film.distributor} · released {film.released}</small></a>
                <b>{film.gross}</b>
                <i style={{ width: `${(dollars(film.gross) / dollars(films[0].gross)) * 100}%` }} aria-hidden="true" />
              </li>
            ))}
          </ol>
          <p className="data-credit">Source: Box Office Mojo · domestic gross for releases in {year}</p>
        </section>
      )}

      {biggestWeekends.length > 0 && (
        <section className="hub section-wrap">
          <HubHeading kicker="RECORD WEEKENDS" title="The biggest" emphasis="weekends" />
          <div className="weekend-podium">
            {biggestWeekends.map((weekend, index) => (
              <Link key={weekend.week} href={`/box-office/${weekend.week}`} className="week-tile tile-movies">
                <span>#{index + 1} · {weekend.dates.toUpperCase()}</span>
                <strong>{weekend.number1}</strong>
                <b>{weekend.topTen}</b>
                <small>Top 10 combined <ArrowUpRight size={12} /></small>
              </Link>
            ))}
          </div>
        </section>
      )}

      {months.length > 0 && (
        <section className="hub section-wrap">
          <HubHeading kicker="WHAT THE WORLD READ" title="Month by" emphasis="month" note="The most-read English Wikipedia articles each month." />
          <div className="month-grid">
            {months.map((month) => (
              <article key={month.month} className="month-card">
                <span className="section-kicker">{month.month.toUpperCase()}</span>
                {month.articles[0]?.image && <img src={month.articles[0].image} alt="" loading="lazy" />}
                <ol>
                  {month.articles.map((article) => (
                    <li key={article.title}>
                      <a href={article.href} target="_blank" rel="noopener noreferrer"><strong>{article.title}</strong>{article.description && <small>{article.description}</small>}</a>
                      <b>{(article.views / 1_000_000).toFixed(1)}M</b>
                    </li>
                  ))}
                </ol>
              </article>
            ))}
          </div>
          <p className="data-credit">Source: Wikimedia pageviews</p>
        </section>
      )}
    </PageShell>
  )
}
