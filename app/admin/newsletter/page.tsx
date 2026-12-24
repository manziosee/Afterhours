import type { Metadata } from 'next'
import Link from 'next/link'
import { Download, Plus } from 'lucide-react'
import { prisma } from '@/lib/db'
import { dateTime, num, timeAgo } from '@/lib/admin/format'
import { emailEnabled } from '@/lib/server/email'
import { Card, Empty, PageTitle } from '@/components/admin/ui'

export const metadata: Metadata = { title: 'Newsletter' }

export default async function NewsletterPage({ searchParams }: { searchParams: Promise<{ sent?: string; failed?: string }> }) {
  const { sent, failed } = await searchParams
  const [issues, subscribers, newThisWeek] = await Promise.all([
    prisma.newsletterIssue.findMany({ orderBy: { updatedAt: 'desc' }, take: 50 }),
    prisma.newsletterSubscriber.count(),
    prisma.newsletterSubscriber.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * 86_400_000) } } }),
  ])
  return (
    <>
      <PageTitle title="Newsletter" description="Write the weekly edit, send yourself a test, then send it to every subscriber.">
        <a className="ad-button" href="/admin/export/newsletter"><Download size={14} /> Subscribers CSV</a>
        <Link className="ad-primary" href="/admin/newsletter/new"><Plus size={15} /> New issue</Link>
      </PageTitle>
      {sent && <p className="form-feedback is-ok">Sent to {num(Number(sent))} subscribers{Number(failed) ? `, ${num(Number(failed))} failed (see Errors)` : ''}.</p>}
      {!emailEnabled() && <p className="form-feedback has-error">Email isn’t set up yet: create a free account at resend.com, add <code>RESEND_API_KEY</code> (and <code>EMAIL_FROM</code> once your domain is verified) in Vercel, then redeploy.</p>}
      <div className="ad-grid">
        <Card title="Subscribers"><div className="ad-stat-value"><strong>{num(subscribers)}</strong></div><p className="ad-muted">+{num(newThisWeek)} in the last 7 days</p></Card>
        <Card title="Issues sent"><div className="ad-stat-value"><strong>{num(issues.filter((issue) => issue.status === 'sent').length)}</strong></div></Card>
        <Card title="Last sent"><div className="ad-stat-value"><strong>{(() => { const last = issues.find((issue) => issue.sentAt); return last?.sentAt ? timeAgo(last.sentAt) : '—' })()}</strong></div></Card>
      </div>
      <Card title="Issues">
        {issues.length ? (
          <table className="ad-table">
            <thead><tr><th>Subject</th><th>Status</th><th>Recipients</th><th>Updated</th><th /></tr></thead>
            <tbody>
              {issues.map((issue) => (
                <tr key={issue.id}>
                  <td><b>{issue.subject}</b>{issue.preheader && <><br /><small className="ad-muted">{issue.preheader}</small></>}</td>
                  <td><span className={`ad-tag ${issue.status === 'sent' ? 'is-ok' : 'is-warn'}`}>{issue.status === 'sent' ? `Sent ${issue.sentAt ? dateTime(issue.sentAt) : ''}` : issue.status === 'sending' ? 'Sending…' : 'Draft'}</span></td>
                  <td>{issue.status === 'sent' ? num(issue.recipients) : '—'}</td>
                  <td>{timeAgo(issue.updatedAt)}</td>
                  <td><Link className="ad-link" href={`/admin/newsletter/${issue.id}`}>{issue.status === 'sent' ? 'Open' : 'Edit'}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty>No issues yet. <Link href="/admin/newsletter/new">Write the first one</Link>.</Empty>}
      </Card>
    </>
  )
}
