import Link from 'next/link'
import { CATEGORIES, categoryHref } from '@/lib/site'
import { CurrentYear } from './current-year'
import { InstallButton } from './pwa/install-button'

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <Link prefetch={false} className="footer-brand" href="/">AFTERHOURS<span>.</span></Link>
      <nav className="footer-nav" aria-label="Footer">
        {CATEGORIES.map((category) => <Link key={category} href={categoryHref(category)} prefetch={false}>{category.toUpperCase()}</Link>)}
        <Link prefetch={false} href="/box-office">BOX OFFICE</Link>
        <Link prefetch={false} href="/charts">CHARTS</Link>
        <Link prefetch={false} href="/play">PLAY</Link>
        <Link prefetch={false} href="/this-week">THIS WEEK</Link>
        <Link prefetch={false} href="/search">SEARCH</Link>
        <Link prefetch={false} href="/suggest">SUGGEST</Link>
        <Link prefetch={false} href="/join">JOIN</Link>
      </nav>
      <InstallButton />
      <span>© <CurrentYear /> AFTERHOURS STUDIO</span>
      <a href="#top">BACK TO TOP ↑</a>
    </footer>
  )
}
