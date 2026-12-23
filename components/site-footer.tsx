import Link from 'next/link'
import { CATEGORIES, categoryHref } from '@/lib/site'
import { CurrentYear } from './current-year'
import { InstallButton } from './pwa/install-button'

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <Link className="footer-brand" href="/">AFTERHOURS<span>.</span></Link>
      <nav className="footer-nav" aria-label="Footer">
        {CATEGORIES.map((category) => <Link key={category} href={categoryHref(category)}>{category.toUpperCase()}</Link>)}
        <Link href="/box-office">BOX OFFICE</Link>
        <Link href="/charts">CHARTS</Link>
        <Link href="/play">PLAY</Link>
        <Link href="/this-week">THIS WEEK</Link>
        <Link href="/search">SEARCH</Link>
        <Link href="/suggest">SUGGEST</Link>
        <Link href="/join">JOIN</Link>
      </nav>
      <InstallButton />
      <span>© <CurrentYear /> AFTERHOURS STUDIO</span>
      <a href="#top">BACK TO TOP ↑</a>
    </footer>
  )
}
