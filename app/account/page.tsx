import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { LayoutDashboard, LogOut } from 'lucide-react'
import { PageShell } from '@/components/page-shell'
import { DeleteForm, PasswordForm, ProfileForm } from '@/components/account/forms'
import { getCurrentUser, isAdminEmail } from '@/lib/auth'
import { logout } from '@/lib/actions/account'

export const metadata: Metadata = { title: 'Your account', robots: { index: false, follow: false } }

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ welcome?: string; admin?: string }> }) {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/account')
  const { welcome, admin } = await searchParams
  const since = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(user.createdAt)
  return (
    <PageShell crumbs={[{ name: 'Home', href: '/' }, { name: 'Account', href: '/account' }]}>
      <section className="account-page">
        <div className="account-intro">
          <span className="section-kicker">{welcome ? 'YOU’RE IN — WELCOME' : `MEMBER SINCE ${since.toUpperCase()}`}</span>
          <h1>Hi, <em>{user.name.split(' ')[0]}.</em></h1>
          <p>{user.email}</p>
          {admin === 'denied' && (
            <p className="form-feedback has-error" role="alert">
              This account is not an admin yet. In Vercel, add <b>{user.email}</b> to <code>ADMIN_EMAILS</code> (Settings → Environment Variables, Production ticked), then redeploy and sign in again.
            </p>
          )}
          <div className="account-actions">
            {isAdminEmail(user.email) && <Link className="form-submit" href="/admin"><LayoutDashboard size={15} /> Open the dashboard</Link>}
            <Link className="account-link" href="/suggest">Suggest something</Link>
            <form action={logout}><button className="account-link" type="submit"><LogOut size={14} /> Sign out</button></form>
          </div>
        </div>
        <div className="account-stack">
          <div className="account-card"><h2>Profile</h2><ProfileForm name={user.name} bio={user.bio ?? ''} favorites={user.favorites} newsletter={user.newsletter} /></div>
          <div className="account-card"><h2>Password</h2><PasswordForm /></div>
          <div className="account-card account-danger"><h2>Delete account</h2><DeleteForm /></div>
        </div>
      </section>
    </PageShell>
  )
}
