import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { SiteHeader } from '@/components/site-header'
import { CATEGORIES, categoryHref, categoryMeta } from '@/lib/site'

export default function NotFound() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <section className="category-hero" style={{ gridTemplateColumns: '1fr' }}>
        <div>
          <span className="section-kicker">404 — WRONG ROOM</span>
          <h1>Lost after<br /><em>hours?</em></h1>
          <p>This page has left the party. Here are a few better places to be tonight.</p>
        </div>
      </section>
      <section className="category-switch section-wrap" aria-label="Categories">
        <span className="section-kicker">PICK YOUR SCENE</span>
        <div>{CATEGORIES.map((category) => <Link prefetch={false} key={category} href={categoryHref(category)} style={{ '--accent': categoryMeta[category].accent } as React.CSSProperties}><i />{category} <ArrowUpRight size={16} /></Link>)}</div>
      </section>
    </main>
  )
}
