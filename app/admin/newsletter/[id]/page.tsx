import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { IssueEditorPage } from '../editor-page'

export const metadata: Metadata = { title: 'Edit newsletter' }

export default async function EditIssuePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const issue = await prisma.newsletterIssue.findUnique({ where: { id } })
  if (!issue) notFound()
  return <IssueEditorPage issue={{ id: issue.id, subject: issue.subject, preheader: issue.preheader ?? '', body: issue.body, status: issue.status }} />
}
