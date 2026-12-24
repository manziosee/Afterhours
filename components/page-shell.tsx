import Link from 'next/link'
import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'
import { absoluteUrl, categoryMeta, type Category } from '@/lib/site'

export type Crumb = { name: string; href?: string }

/** Header + footer + breadcrumbs (with structured data) shared by every data page. */
export function PageShell({ active, accent, crumbs, children }: { active?: Category; accent?: string; crumbs: Crumb[]; children: React.ReactNode }) {
  const breadcrumbData = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, name: crumb.name, ...(crumb.href ? { item: absoluteUrl(crumb.href) } : {}) })),
  }
  return (
    <main id="top" className="min-h-screen bg-background text-foreground detail-page" style={{ '--accent': accent ?? (active ? categoryMeta[active].accent : '#7b5cff') } as React.CSSProperties}>
      <SiteHeader active={active} />
      <nav className="breadcrumbs detail-crumbs" aria-label="Breadcrumb">
        {crumbs.map((crumb, index) => (
          <span key={crumb.name}>
            {index > 0 && <span aria-hidden="true">/</span>}
            {crumb.href && index < crumbs.length - 1 ? <Link href={crumb.href} prefetch={false}>{crumb.name}</Link> : <span>{crumb.name}</span>}
          </span>
        ))}
      </nav>
      {children}
      <SiteFooter />
      <JsonLd data={breadcrumbData} />
    </main>
  )
}

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
}
