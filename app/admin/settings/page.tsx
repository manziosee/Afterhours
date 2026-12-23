import type { Metadata } from 'next'
import { KeyRound, LogOut, UserRound } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { dateTime, timeAgo } from '@/lib/admin/format'
import { parseUserAgent } from '@/lib/server/request-info'
import { logout } from '@/lib/actions/account'
import { PasswordForm, ProfileForm } from '@/components/account/forms'
import { Card, PageTitle } from '@/components/admin/ui'

export const metadata: Metadata = { title: 'Settings' }

export default async function SettingsPage() {
  const admin = await requireAdmin()
  const [sessions, lastChange] = await Promise.all([
    prisma.session.findMany({ where: { userId: admin.id, expiresAt: { gt: new Date() } }, orderBy: { createdAt: 'desc' }, take: 10 }),
    prisma.loginEvent.findFirst({ where: { userId: admin.id, kind: 'login' }, orderBy: { createdAt: 'desc' }, skip: 1 }),
  ])

  return (
    <>
      <PageTitle title="Settings" description="Your admin profile, password and where you are signed in." />
      <div className="ad-grid ad-grid-2 ad-settings">
        <Card title="Change password">
          <p className="ad-muted ad-settings-note"><KeyRound size={14} /> After you change it, every other device is signed out. This one stays signed in.</p>
          <PasswordForm />
        </Card>
        <Card title="Profile">
          <p className="ad-muted ad-settings-note"><UserRound size={14} /> {admin.email} · admin since {dateTime(admin.createdAt)}</p>
          <ProfileForm name={admin.name} bio={admin.bio ?? ''} favorites={admin.favorites} newsletter={admin.newsletter} />
        </Card>
      </div>
      <Card title="Where you are signed in">
        <table className="ad-table">
          <thead><tr><th>Device</th><th>Signed in</th><th>Location</th><th>Expires</th></tr></thead>
          <tbody>
            {sessions.map((session) => {
              const { browser, os, device } = parseUserAgent(session.userAgent ?? '')
              return (
                <tr key={session.id}>
                  <td>{browser} on {os} · {device}</td>
                  <td>{timeAgo(session.createdAt)}</td>
                  <td>{session.country ?? 'Unknown'}{session.ip ? <small> · {session.ip}</small> : null}</td>
                  <td>{dateTime(session.expiresAt)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <div className="ad-settings-foot">
          <span className="ad-muted">{lastChange ? `Previous sign-in: ${dateTime(lastChange.createdAt)}` : ''}</span>
          <form action={logout}><button className="ad-button" type="submit"><LogOut size={14} /> Sign out</button></form>
        </div>
      </Card>
    </>
  )
}
