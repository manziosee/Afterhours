import Link from 'next/link'
import { ArrowLeft, ArrowUpRight, MoonStar } from 'lucide-react'
import { NewsletterForm } from '@/components/home/newsletter-form'
import type { StoryEntry } from '@/lib/content'
import { absoluteUrl, categoryHref, categoryMeta, site } from '@/lib/site'
import { ReadingProgress } from './reading-progress'
import { ShareBar } from './share-button'
import { StoryEngage } from './story-engage'

export function ArticleView({ story, related }: { story: StoryEntry; related: StoryEntry[] }) {
  const url = absoluteUrl(`/stories/${story.slug}`)
  const meta = categoryMeta[story.data.category]

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: story.title,
      description: story.data.description,
      image: story.data.image ? [story.data.image] : undefined,
      datePublished: story.data.date,
      dateModified: story.data.date,
      mainEntityOfPage: url,
      keywords: story.data.tags.join(', '),
      author: { '@type': 'Organization', name: site.name, url: site.url },
      publisher: { '@type': 'Organization', name: site.name, logo: { '@type': 'ImageObject', url: absoluteUrl('/icon.svg') } },
      articleSection: story.data.category,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: site.url },
        { '@type': 'ListItem', position: 2, name: story.data.category, item: absoluteUrl(categoryHref(story.data.category)) },
        { '@type': 'ListItem', position: 3, name: story.title, item: url },
      ],
    },
  ]

  return (
    <main className="article-page" style={{ '--accent': meta.accent } as React.CSSProperties}>
      <ReadingProgress color={meta.accent} />
      <header className="article-header"><Link className="article-brand" href="/" prefetch={false}><MoonStar size={17} /> AFTERHOURS<span>.</span></Link><Link className="article-back" href="/#dispatches"><ArrowLeft size={15} /> ALL STORIES</Link></header>
      <article>
        <div className="article-intro">
          <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/" prefetch={false}>Home</Link><span>/</span><Link prefetch={false} href={categoryHref(story.data.category)}>{story.data.category}</Link></nav>
          <div className="article-meta font-mono">
            <Link prefetch={false} href={categoryHref(story.data.category)} className="category-chip"><i />{story.data.category}</Link>
            <span>{story.data.format}</span>
            <time dateTime={story.data.date}>{new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${story.data.date}T12:00:00Z`))}</time>
          </div>
          <h1>{story.title}</h1>
          <p className="article-deck">{story.data.description}</p>
          <ShareBar url={url} title={story.title} />
        </div>
        {story.data.image && <figure className="article-image"><img src={story.data.image} alt={story.title} /><figcaption>AFTERHOURS / {story.data.category.toUpperCase()}</figcaption></figure>}
        <div className="article-body">
          <div className="article-prose font-serif" dangerouslySetInnerHTML={{ __html: story.html }} />
          {story.data.tags.length > 0 && <ul className="article-tags" aria-label="Topics">{story.data.tags.map((tag) => <li key={tag}>#{tag.replace(/\s+/g, '')}</li>)}</ul>}
          <div className="article-end-share"><p>Enjoyed this? Pass it to a friend — that&apos;s how good things travel.</p><ShareBar url={url} title={story.title} /></div>
        </div>
        <StoryEngage story={{ slug: story.slug, title: story.title, image: story.data.image || undefined, category: story.data.category }} />
      </article>
      <section className="article-newsletter"><div><span className="section-kicker">DON&apos;T MISS THE NEXT ONE</span><h2>Get the weekly <em>edit.</em></h2><p>The best of movies, music, sport and nights out — once a week, no noise.</p></div><NewsletterForm /></section>
      {related.length > 0 && (
        <section className="related-stories">
          <div className="related-heading"><span className="section-kicker">KEEP WANDERING</span><h2>Read <em>next</em></h2></div>
          <div className="related-grid">
            {related.map((entry) => (
              <Link href={`/stories/${entry.slug}`} className="related-card" key={entry.slug}>
                {entry.data.image && <img src={entry.data.image} alt="" loading="lazy" />}
                <span><i style={{ background: categoryMeta[entry.data.category].accent }} />{entry.data.category} <ArrowUpRight size={14} /></span>
                <h3>{entry.title}</h3>
                <p>{entry.data.description}</p>
              </Link>
            ))}
          </div>
          <Link prefetch={false} className="more-link" href={categoryHref(story.data.category)}>MORE {story.data.category.toUpperCase()} <ArrowUpRight size={14} /></Link>
        </section>
      )}
      <footer className="article-footer"><Link href="/" prefetch={false}>AFTERHOURS<span>.</span></Link><span>INDEPENDENT BY NATURE · OPEN LATE BY DESIGN</span><Link href="/#newsletter">GET IN THE LOOP</Link></footer>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
    </main>
  )
}
