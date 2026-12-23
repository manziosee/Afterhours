import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowUpRight } from 'lucide-react'
import { HubHeading, NewsGrid } from '@/components/live/blocks'
import { JsonLd, PageShell } from '@/components/page-shell'
import { ShareBar } from '@/components/story/share-button'
import { fetchJson } from '@/lib/live/fetch'
import { getGoogleNews } from '@/lib/live/world-sports'
import { search, searchTopics, topicHref, wikiHref } from '@/lib/search'
import { absoluteUrl, site } from '@/lib/site'

type Props = { params: Promise<{ title: string }> }
type Summary = { type?: string; title: string; description?: string; extract?: string; thumbnail?: { source: string }; originalimage?: { source: string; width?: number } }

export const revalidate = 900

const getSummary = async (title: string) => {
  const summary = await fetchJson<Summary>(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}?redirect=true`, 21600)
  return summary?.title ? summary : null
}

/** "Drake (musician)" → news search for "Drake musician", so the headlines are about the right Drake. */
const newsQuery = (title: string) => title.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim()
const baseName = (title: string) => title.replace(/\s*\(.*\)$/, '')

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { title: raw } = await params
  const topic = await getSummary(decodeURIComponent(raw))
  if (!topic) return {}
  const title = `${topic.title} — latest news & profile`
  const description = `${topic.description ? `${topic.description}. ` : ''}The latest headlines about ${baseName(topic.title)}, plus a quick profile and related teams, films and music.`
  const href = topicHref(topic.title)
  return { title, description, alternates: { canonical: href }, openGraph: { title: `${title} | ${site.name}`, description, url: href, images: topic.originalimage ? [topic.originalimage.source] : undefined } }
}

export default async function TopicPage({ params }: Props) {
  const { title: raw } = await params
  const topic = await getSummary(decodeURIComponent(raw))
  if (!topic) notFound()
  const name = baseName(topic.title)
  const isList = topic.type === 'disambiguation'
  const [news, related, onSite] = await Promise.all([isList ? Promise.resolve([]) : getGoogleNews(newsQuery(topic.title), 9, 900, false), searchTopics(name, 9), search(name)])
  const others = related.filter((item) => item.title !== topic.title).slice(0, 8)
  const href = topicHref(topic.title)
  const image = topic.originalimage && (topic.originalimage.width ?? 0) <= 2400 ? topic.originalimage.source : topic.thumbnail?.source

  return (
    <PageShell crumbs={[{ name: 'Home', href: '/' }, { name: 'Search', href: `/search?q=${encodeURIComponent(name)}` }, { name: topic.title, href }]}>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', name: `${topic.title} — latest news`, url: absoluteUrl(href), about: { '@type': 'Thing', name: topic.title, description: topic.description, sameAs: wikiHref(topic.title) } }} />
      <section className="artist-hero topic-hero">
        {image && <img className="artist-cover topic-cover" src={image} alt="" />}
        <div>
          <span className="section-kicker">{(topic.description ?? 'Profile').toUpperCase()}</span>
          <h1>{topic.title}</h1>
          {topic.extract && <p className="topic-extract">{topic.extract}</p>}
          <div className="movie-actions">
            <a className="pill-button" href={wikiHref(topic.title)} target="_blank" rel="noopener noreferrer">Read the full profile on Wikipedia <ArrowUpRight size={14} /></a>
            <Link className="pill-button ghost" href={`/search?q=${encodeURIComponent(name)}`}>Search again</Link>
          </div>
          <ShareBar url={absoluteUrl(href)} title={`${topic.title}: the latest news`} />
        </div>
      </section>

      {news.length > 0 && (
        <section className="hub section-wrap">
          <HubHeading kicker="LATEST NEWS" title="What's" emphasis="happening" note={`Live headlines about ${name} from news sites around the world.`} />
          <div className="market-columns"><NewsGrid items={news} compact /></div>
        </section>
      )}

      {onSite.length > 0 && (
        <section className="hub section-wrap">
          <HubHeading kicker="ON AFTERHOURS" title="Related" emphasis="pages" />
          <div className="topic-grid">
            {onSite.slice(0, 8).map((hit) => (
              <Link key={hit.href} href={hit.href} className="topic-card">
                {hit.image ? <img src={hit.image} alt="" loading="lazy" className={hit.type === 'Team' ? 'is-logo' : ''} /> : <span className="search-initial">{hit.title.slice(0, 1)}</span>}
                <span><strong>{hit.title}</strong><small>{hit.type}{hit.subtitle ? ` · ${hit.subtitle}` : ''}</small></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section className="hub section-wrap">
          <HubHeading kicker={isList ? 'WHICH ONE DID YOU MEAN?' : 'ALSO CALLED'} title={`More named`} emphasis={name} />
          <div className="topic-grid">
            {others.map((item) => (
              <Link key={item.title} href={item.href} className="topic-card">
                {item.image ? <img src={item.image} alt="" loading="lazy" /> : <span className="search-initial">{item.title.slice(0, 1)}</span>}
                <span><strong>{item.title}</strong>{item.description && <small>{item.description}</small>}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      <p className="section-wrap money-note">Profile text from Wikipedia (CC BY-SA). Headlines link to their original publishers via Google News.</p>
    </PageShell>
  )
}
