import type { Metadata } from 'next'
import { BellRing, KeyRound, LogOut, UserRound } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { dateTime, timeAgo } from '@/lib/admin/format'
import { parseUserAgent } from '@/lib/server/request-info'
import { logout } from '@/lib/actions/account'
import { saveAlerts, sendReportNow } from '@/lib/actions/admin'
import { adminRecipients, getAlertPrefs } from '@/lib/server/alerts'
import { emailEnabled } from '@/lib/server/email'
import { ActionForm } from '@/components/admin/action-form'
import { PasswordForm, ProfileForm } from '@/components/account/forms'
import { Card, PageTitle } from '@/components/admin/ui'

export const metadata: Metadata = { title: 'Settings' }

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  const admin = await requireAdmin()
  const { reset } = await searchParams
  const [sessions, lastChange, prefs, recipients] = await Promise.all([
    prisma.session.findMany({ where: { userId: admin.id, expiresAt: { gt: new Date() } }, orderBy: { createdAt: 'desc' }, take: 10 }),
    prisma.loginEvent.findFirst({ where: { userId: admin.id, kind: 'login' }, orderBy: { createdAt: 'desc' }, skip: 1 }),
    getAlertPrefs(),
    adminRecipients(),
  ])

  return (
    <>
      <PageTitle title="Settings" description="Your admin profile, password, email alerts and where you are signed in." />
      {reset && <p className="ad-notice" role="status">Your password was reset and you’re signed in. Every other device was signed out.</p>}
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
      <Card title="Email alerts">
        <p className="ad-muted ad-settings-note"><BellRing size={14} /> {emailEnabled() ? <>Sent to {recipients.join(', ')}.</> : <>Email isn’t set up yet. Add <code>RESEND_API_KEY</code> in Vercel to switch these on.</>}</p>
        <form action={saveAlerts} className="ad-alert-prefs">
          <label><input type="checkbox" name="errors" defaultChecked={prefs.errors} /> <span><b>When something breaks</b><small>Problems with the site itself — at most one email an hour. Outside news sources hiccuping don’t count.</small></span></label>
          <label><input type="checkbox" name="suggestions" defaultChecked={prefs.suggestions} /> <span><b>When a suggestion arrives</b><small>The message, who sent it and where from.</small></span></label>
          <label><input type="checkbox" name="weekly" defaultChecked={prefs.weekly} /> <span><b>Weekly report every Monday</b><small>Visitors, top stories, top searches, countries and new members.</small></span></label>
          <button className="ad-button" type="submit">Save alerts</button>
        </form>
        <ActionForm action={sendReportNow} submit="Send this week’s report now" pending="Sending…" className="ad-report-now" />
      </Card>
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
