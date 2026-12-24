import Link from 'next/link'
import { Copy, Trash2 } from 'lucide-react'
import { prisma } from '@/lib/db'
import { absoluteUrl } from '@/lib/site'
import { getPublishedEntries } from '@/lib/stories'
import { emailEnabled } from '@/lib/server/email'
import { deleteIssue, duplicateIssue } from '@/lib/actions/newsletter'
import { IssueEditor, type EditableIssue } from '@/components/admin/issue-editor'
import { PageTitle } from '@/components/admin/ui'

export async function IssueEditorPage({ issue }: { issue?: EditableIssue }) {
  const [subscribers, entries] = await Promise.all([prisma.newsletterSubscriber.count(), getPublishedEntries()])
  const latest = entries.slice(0, 3).map((entry) => ({
    title: entry.title,
    description: entry.data.description,
    url: absoluteUrl(`/stories/${entry.slug}`),
    image: entry.data.image ? (entry.data.image.startsWith('/') ? absoluteUrl(entry.data.image) : entry.data.image) : undefined,
  }))
  return (
    <>
      <PageTitle title={issue ? (issue.status === 'sent' ? 'Sent newsletter' : 'Edit newsletter') : 'New newsletter'}>
        <Link className="ad-button" href="/admin/newsletter">All issues</Link>
        {issue?.id && <form action={duplicateIssue}><input type="hidden" name="id" value={issue.id} /><button className="ad-button" type="submit"><Copy size={14} /> Duplicate</button></form>}
        {issue?.id && issue.status !== 'sent' && <form action={deleteIssue}><input type="hidden" name="id" value={issue.id} /><button className="ad-button is-danger" type="submit"><Trash2 size={14} /> Delete</button></form>}
      </PageTitle>
      <IssueEditor issue={issue ?? { subject: '', preheader: '', body: '', status: 'draft' }} subscribers={subscribers} latest={latest} emailReady={emailEnabled()} />
    </>
  )
}
