import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowUpRight } from 'lucide-react'
import { NewsletterForm } from '@/components/home/newsletter-form'
import { StoryBrowser } from '@/components/home/story-browser'
import { CategoryHub } from '@/components/live/category-hubs'
import { SiteHeader } from '@/components/site-header'
import { absoluteUrl, CATEGORIES, categoryFromSlug, categoryHref, categoryMeta, site } from '@/lib/site'
import { getStorySummaries } from '@/lib/stories'

type RouteProps = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const revalidate = 300

export function generateStaticParams() {
  return CATEGORIES.map((category) => ({ slug: categoryMeta[category].slug }))
}

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const { slug } = await params
  const category = categoryFromSlug(slug)
  if (!category) return {}
  const title = `${category} — stories, guides & picks`
  const description = categoryMeta[category].blurb
  return {
    title,
    description,
    alternates: { canonical: categoryHref(category) },
    openGraph: { type: 'website', url: categoryHref(category), title: `${title} | ${site.name}`, description },
    twitter: { card: 'summary_large_image', title: `${title} | ${site.name}`, description },
  }
}

export default async function CategoryPage({ params }: RouteProps) {
  const { slug } = await params
  const category = categoryFromSlug(slug)
  if (!category) notFound()

  const meta = categoryMeta[category]
  const all = await getStorySummaries()
  const stories = all.filter((story) => story.category === category)
  const lead = stories[0]

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${category} — ${site.name}`,
    description: meta.blurb,
    url: absoluteUrl(categoryHref(category)),
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: stories.map((story, index) => ({ '@type': 'ListItem', position: index + 1, url: absoluteUrl(`/stories/${story.slug}`), name: story.title })),
    },
  }

  return (
    <main id="top" className="min-h-screen bg-background text-foreground" style={{ '--accent': meta.accent } as React.CSSProperties}>
      <SiteHeader active={category} />
      <section className="category-hero">
        <div>
          <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><span>{category}</span></nav>
          <h1>{meta.headline[0]}<br /><em>{meta.headline[1]}</em></h1>
          <p>{meta.blurb}</p>
          <span className="category-count font-mono"><i />{stories.length} {stories.length === 1 ? 'STORY' : 'STORIES'} IN {category.toUpperCase()}</span>
        </div>
        {lead && (
          <Link href={`/stories/${lead.slug}`} className="category-lead">
            <img src={lead.image} alt="" />
            <div><span className="font-mono">LATEST IN {category.toUpperCase()}</span><h2>{lead.title}</h2><span className="feature-cta">READ NOW <ArrowUpRight size={15} /></span></div>
          </Link>
        )}
      </section>
      <CategoryHub category={category} />
      {stories.length > 0
        ? <StoryBrowser stories={stories} title="Afterhours on" emphasis={category.toLowerCase()} showFilters={false} />
        : <section className="section-wrap empty-state"><p>New {category.toLowerCase()} stories are on their way.</p></section>}
      <section className="category-switch section-wrap" aria-label="Other categories">
        <span className="section-kicker">KEEP EXPLORING</span>
        <div>{CATEGORIES.filter((other) => other !== category).map((other) => <Link key={other} href={categoryHref(other)} style={{ '--accent': categoryMeta[other].accent } as React.CSSProperties}><i />{other} <ArrowUpRight size={16} /></Link>)}</div>
      </section>
      <section className="newsletter" id="newsletter"><div><span className="section-kicker">THE WEEKLY EDIT</span><h2>More {category.toLowerCase()},<br /><em>weekly.</em></h2><p>One email a week with the best new stories. Free, and easy to leave.</p></div><NewsletterForm /></section>
      <footer className="site-footer"><Link className="footer-brand" href="/">AFTERHOURS<span>.</span></Link><span>AN INDEPENDENT CULTURE JOURNAL</span><span>© 2026 AFTERHOURS STUDIO</span><a href="#top">BACK TO TOP ↑</a></footer>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
    </main>
  )
}
