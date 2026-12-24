import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import {
  AlertTriangle, ArrowUpRight, Bell, BookOpen, Mail, Compass, Database, FileText, Globe2, Home, LayoutDashboard, Lightbulb, LogOut, MessageSquare, MoonStar, Radio, Newspaper, Search, Settings, Users,
} from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { dbEnabled, prisma } from '@/lib/db'
import { logout } from '@/lib/actions/account'
import { NavLink } from '@/components/admin/nav-link'
import { ThemeToggle } from '@/components/theme-toggle'
import './admin.css'

export const metadata: Metadata = { title: { default: 'Dashboard', template: '%s — Afterhours dashboard' }, robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

async function counts() {
  try {
    const [suggestions, errors] = await Promise.all([
      prisma.suggestion.count({ where: { status: 'new' } }),
      prisma.errorLog.count({ where: { resolved: false, NOT: { source: 'feed' }, createdAt: { gte: new Date(Date.now() - 86_400_000) } } }),
    ])
    return { suggestions, errors }
  } catch {
    return { suggestions: 0, errors: 0 }
  }
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin()
  const { suggestions, errors } = dbEnabled ? await counts() : { suggestions: 0, errors: 0 }

  return (
    <div className="admin">
      <aside className="ad-rail" aria-label="Apps">
        <Link href="/admin" className="ad-rail-logo" aria-label="Dashboard home"><MoonStar size={18} strokeWidth={2.4} /></Link>
        <Link href="/" className="ad-rail-btn" title="Website"><Home size={18} /></Link>
        <Link href="/search" className="ad-rail-btn" title="Search the site"><Compass size={18} /></Link>
        <Link href="/admin/suggestions" className="ad-rail-btn" title="Suggestions"><Lightbulb size={18} /></Link>
        <Link href="/admin/errors" className="ad-rail-btn" title="Errors"><Bell size={18} /></Link>
        <span className="ad-rail-spacer" />
        <Link href="/admin/settings" className="ad-rail-btn" title="Settings"><Settings size={18} /></Link>
        <Link href="/admin/settings" className="ad-rail-avatar" title={admin.email}>{admin.name.charAt(0).toUpperCase()}</Link>
      </aside>

      <nav className="ad-side" aria-label="Dashboard">
        <div className="ad-org">
          <span className="ad-org-mark"><MoonStar size={14} /></span>
          <div><strong>Afterhours</strong><small>Admin</small></div>
        </div>
        <Link href="/" className="ad-back"><ArrowUpRight size={13} /> Open website</Link>
        <Suspense>
          <p className="ad-group">GENERAL</p>
          <NavLink href="/admin"><LayoutDashboard size={16} /> Home</NavLink>
          <NavLink href="/admin/live"><Radio size={16} /> Live now</NavLink>
          <NavLink href="/admin/content"><FileText size={16} /> What people read</NavLink>
          <NavLink href="/admin/audience"><Globe2 size={16} /> Audience & shares</NavLink>
          <p className="ad-group">PEOPLE</p>
          <NavLink href="/admin/users"><Users size={16} /> Users & logins</NavLink>
          <NavLink href="/admin/searches"><Search size={16} /> Searches</NavLink>
          <NavLink href="/admin/suggestions" badge={suggestions}><Lightbulb size={16} /> Suggestions</NavLink>
          <NavLink href="/admin/comments"><MessageSquare size={16} /> Comments</NavLink>
          <p className="ad-group">PUBLISH</p>
          <NavLink href="/admin/stories"><BookOpen size={16} /> Stories</NavLink>
          <NavLink href="/admin/newsletter"><Mail size={16} /> Newsletter</NavLink>
          <NavLink href="/admin/news"><Newspaper size={16} /> News & sources</NavLink>
          <p className="ad-group">SYSTEM</p>
          <NavLink href="/admin/errors" badge={errors}><AlertTriangle size={16} /> Errors</NavLink>
          <NavLink href="/admin/system"><Database size={16} /> Bandwidth & system</NavLink>
          <NavLink href="/admin/settings"><Settings size={16} /> Settings</NavLink>
        </Suspense>
      </nav>

      <div className="ad-main">
        <header className="ad-top">
          <form action="/admin/users" className="ad-search">
            <Search size={15} />
            <input name="q" placeholder="Find a user by name or email…" aria-label="Find a user" />
          </form>
          <div className="ad-top-actions">
            <Link href="/admin/errors" className="ad-icon" aria-label={`${errors} new errors`} title="Errors in the last 24 hours"><Bell size={17} />{errors > 0 && <i />}</Link>
            <ThemeToggle />
            <Link href="/admin/settings" className="ad-icon" aria-label="Settings" title="Settings"><Settings size={17} /></Link>
            <form action={logout}><button className="ad-icon" type="submit" aria-label="Sign out" title="Sign out"><LogOut size={16} /></button></form>
            <Link href="/" className="ad-primary">View site <ArrowUpRight size={14} /></Link>
          </div>
        </header>
        {!dbEnabled && <div className="ad-warning">No database is connected. Add <code>DATABASE_URL</code> in Vercel → Settings → Environment Variables, then redeploy.</div>}
        <main className="ad-content">{children}</main>
      </div>
    </div>
  )
}
