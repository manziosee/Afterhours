'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'

/** Sidebar link that keeps the chosen period and highlights the current page. */
export function NavLink({ href, children, badge }: { href: string; children: React.ReactNode; badge?: number }) {
  const pathname = usePathname()
  const range = useSearchParams().get('range')
  const active = href === '/admin' ? pathname === '/admin' : pathname.startsWith(href)
  return (
    <Link href={range ? `${href}?range=${range}` : href} className={`ad-nav-link ${active ? 'is-active' : ''}`} aria-current={active ? 'page' : undefined}>
      {children}
      {badge ? <span className="ad-badge">{badge > 99 ? '99+' : badge}</span> : null}
    </Link>
  )
}
