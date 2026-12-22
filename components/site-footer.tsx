import Link from 'next/link'
import { CATEGORIES, categoryHref } from '@/lib/site'
import { CurrentYear } from './current-year'

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <Link className="footer-brand" href="/">AFTERHOURS<span>.</span></Link>
      <nav className="footer-nav" aria-label="Footer">{CATEGORIES.map((category) => <Link key={category} href={categoryHref(category)}>{category.toUpperCase()}</Link>)}</nav>
      <span>© <CurrentYear /> AFTERHOURS STUDIO</span>
      <a href="#top">BACK TO TOP ↑</a>
    </footer>
  )
}
