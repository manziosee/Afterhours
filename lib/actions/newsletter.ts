'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { emailEnabled, sendBatch, sendEmail } from '@/lib/server/email'
import { renderIssue } from '@/lib/server/newsletter'

export type IssueState = { error?: string; ok?: string; id?: string }

const schema = z.object({
  subject: z.string().trim().min(3, 'Write a subject line.').max(150),
  preheader: z.string().trim().max(200),
  body: z.string().trim().min(20, 'Write the email (at least 20 characters).').max(100_000),
})

export async function saveIssue(_state: IssueState, form: FormData): Promise<IssueState> {
  const admin = await requireAdmin()
  const intent = String(form.get('intent') ?? 'save') // save | test | send
  const id = String(form.get('id') ?? '') || null
  const parsed = schema.safeParse({ subject: form.get('subject') ?? '', preheader: form.get('preheader') ?? '', body: form.get('body') ?? '' })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, id: id ?? undefined }
  const existing = id ? await prisma.newsletterIssue.findUnique({ where: { id } }) : null
  if (existing?.status === 'sent') return { error: 'This issue was already sent. Duplicate it to send again.', id: existing.id }
  const issue = existing
    ? await prisma.newsletterIssue.update({ where: { id: existing.id }, data: { subject: parsed.data.subject, preheader: parsed.data.preheader || null, body: parsed.data.body } })
    : await prisma.newsletterIssue.create({ data: { subject: parsed.data.subject, preheader: parsed.data.preheader || null, body: parsed.data.body } })
  revalidatePath('/admin/newsletter')

  if (intent === 'test' || intent === 'send') {
    if (!emailEnabled()) return { error: 'Email isn’t set up yet: add RESEND_API_KEY in Vercel, then redeploy.', id: issue.id }
  }
  if (intent === 'test') {
    const rendered = await renderIssue(issue, admin.email)
    const result = await sendEmail({ to: admin.email, subject: `[Test] ${issue.subject}`, html: rendered.html, text: rendered.text })
    return result.ok ? { ok: `Test sent to ${admin.email}.`, id: issue.id } : { error: result.error, id: issue.id }
  }
  if (intent === 'send') {
    if (String(form.get('confirm') ?? '') !== 'yes') return { error: 'Tick the confirmation box first.', id: issue.id }
    const subscribers = await prisma.newsletterSubscriber.findMany({ select: { email: true } })
    if (!subscribers.length) return { error: 'There are no subscribers yet.', id: issue.id }
    await prisma.newsletterIssue.update({ where: { id: issue.id }, data: { status: 'sending' } })
    const emails = await Promise.all(subscribers.map(async ({ email }) => {
      const rendered = await renderIssue(issue, email)
      return { to: email, subject: issue.subject, html: rendered.html, text: rendered.text, headers: rendered.headers }
    }))
    const { sent, failed } = await sendBatch(emails)
    await prisma.newsletterIssue.update({ where: { id: issue.id }, data: { status: sent ? 'sent' : 'draft', recipients: sent, failed, sentAt: sent ? new Date() : null } })
    revalidatePath('/admin/newsletter')
    if (!sent) return { error: 'Nothing could be sent. See Errors for what the email service said.', id: issue.id }
    redirect(`/admin/newsletter?sent=${sent}&failed=${failed}`)
  }
  if (!existing) redirect(`/admin/newsletter/${issue.id}?saved=1`)
  return { ok: 'Draft saved.', id: issue.id }
}

export async function duplicateIssue(form: FormData) {
  await requireAdmin()
  const source = await prisma.newsletterIssue.findUnique({ where: { id: String(form.get('id') ?? '') } })
  if (!source) redirect('/admin/newsletter')
  const copy = await prisma.newsletterIssue.create({ data: { subject: source.subject, preheader: source.preheader, body: source.body } })
  redirect(`/admin/newsletter/${copy.id}`)
}

export async function deleteIssue(form: FormData) {
  await requireAdmin()
  await prisma.newsletterIssue.deleteMany({ where: { id: String(form.get('id') ?? ''), status: { not: 'sent' } } })
  redirect('/admin/newsletter')
}
