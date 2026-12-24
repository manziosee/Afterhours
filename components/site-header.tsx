'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Menu, MoonStar, Search, X } from 'lucide-react'
import { ThemeToggle } from './theme-toggle'
import { AccountButton } from './account/account-button'
import { CATEGORIES, categoryHref, categoryMeta, type Category } from '@/lib/site'

export function SiteHeader({ active }: { active?: Category }) {
  const [open, setOpen] = useState(false)

  return (
    <header className="site-header">
      <Link className="brand" href="/" prefetch={false} aria-label="Afterhours home"><span className="brand-mark"><MoonStar size={17} strokeWidth={2.2} /></span><span>AFTER<br className="brand-break" />HOURS<span className="brand-period">.</span></span></Link>
      <nav id="main-nav" className={`main-nav ${open ? 'nav-open' : ''}`} aria-label="Categories">
        {CATEGORIES.map((category) => (
          <Link key={category} href={categoryHref(category)} prefetch={false} className={active === category ? 'is-current' : ''} aria-current={active === category ? 'page' : undefined} onClick={() => setOpen(false)} style={{ '--accent': categoryMeta[category].accent } as React.CSSProperties}>
            <i aria-hidden="true" />{category}
          </Link>
        ))}
      </nav>
      <div className="header-actions">
        <Link className="icon-button header-search" href="/search" prefetch={false} aria-label="Search"><Search size={18} /></Link>
        <ThemeToggle />
        <AccountButton />
        <button type="button" className="icon-button menu-trigger" aria-expanded={open} aria-controls="main-nav" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((value) => !value)}>{open ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
    </header>
  )
}
