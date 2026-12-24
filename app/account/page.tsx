import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { LayoutDashboard, LogOut } from 'lucide-react'
import { PageShell } from '@/components/page-shell'
import { DeleteForm, PasswordForm, ProfileForm } from '@/components/account/forms'
import { getCurrentUser, isAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { teamHref, type LeagueKey } from '@/lib/live/leagues'
import { logout } from '@/lib/actions/account'

export const metadata: Metadata = { title: 'Your account', robots: { index: false, follow: false } }

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ welcome?: string; admin?: string; reset?: string }> }) {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/account')
  const { welcome, admin, reset } = await searchParams
  const saved = await prisma.savedItem.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 60 })
  const stories = saved.filter((item) => item.kind === 'story')
  const teams = saved.filter((item) => item.kind === 'team')
  const since = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(user.createdAt)
  return (
    <PageShell crumbs={[{ name: 'Home', href: '/' }, { name: 'Account', href: '/account' }]}>
      <section className="account-page">
        <div className="account-intro">
          <span className="section-kicker">{welcome ? 'YOU’RE IN — WELCOME' : `MEMBER SINCE ${since.toUpperCase()}`}</span>
          <h1>Hi, <em>{user.name.split(' ')[0]}.</em></h1>
          <p>{user.email}</p>
          {reset && <p className="form-feedback" role="status">Your password was changed and you’re signed in.</p>}
          {admin === 'denied' && (
            <p className="form-feedback has-error" role="alert">
              This account is not an admin yet. An admin can promote it from Dashboard → Users, or add <b>{user.email}</b> to <code>ADMIN_EMAILS</code> in Vercel and redeploy.
            </p>
          )}
          <div className="account-actions">
            {isAdmin(user) && <Link className="form-submit" href="/admin"><LayoutDashboard size={15} /> Open the dashboard</Link>}
            <Link className="account-link" href="/suggest">Suggest something</Link>
            <form action={logout}><button className="account-link" type="submit"><LogOut size={14} /> Sign out</button></form>
          </div>
        </div>
        <div className="account-stack">
          <div className="account-card"><h2>Saved stories</h2>
            {stories.length ? <ul className="saved-list">{stories.map((item) => <li key={item.id}><Link href={item.href ?? `/stories/${item.key}`}>{item.image ? <img src={item.image} alt="" loading="lazy" /> : <span />}<span><small>{item.meta}</small><b>{item.label}</b></span></Link></li>)}</ul>
              : <p className="saved-empty">Tap <b>Save for later</b> under any story and it shows up here — on every device you sign in on.</p>}
          </div>
          <div className="account-card"><h2>Teams you follow</h2>
            {teams.length ? <ul className="saved-list is-teams">{teams.map((item) => <li key={item.id}><Link href={teamHref(item.key.split(':')[0] as LeagueKey, item.key.split(':').slice(1).join(':'), item.label)}>{item.image ? <img src={item.image} alt="" loading="lazy" /> : <span />}<span><small>{item.meta?.toUpperCase()}</small><b>{item.label}</b></span></Link></li>)}</ul>
              : <p className="saved-empty">Open any team page and tap <b>Follow team</b>. Followed teams sync to your account, and you can turn on score alerts from <Link href="/sport">Sport</Link>.</p>}
          </div>
          <div className="account-card"><h2>Profile</h2><ProfileForm name={user.name} bio={user.bio ?? ''} favorites={user.favorites} newsletter={user.newsletter} /></div>
          <div className="account-card"><h2>Password</h2><PasswordForm /></div>
          <div className="account-card account-danger"><h2>Delete account</h2><DeleteForm /></div>
        </div>
      </section>
    </PageShell>
  )
}
