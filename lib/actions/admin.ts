'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/db'
import { adminEmails, isAdminEmail, requireAdmin } from '@/lib/auth'
import { emailEnabled, escapeHtml, layout, sendEmail } from '@/lib/server/email'
import { saveAlertPrefs, sendWeeklyReport } from '@/lib/server/alerts'

const STATUSES = ['new', 'planned', 'done', 'dismissed']

export async function updateSuggestion(form: FormData) {
  await requireAdmin()
  const id = String(form.get('id') ?? '')
  const status = String(form.get('status') ?? '')
  const note = String(form.get('note') ?? '').trim().slice(0, 1000)
  if (!id || !STATUSES.includes(status)) return
  await prisma.suggestion.update({ where: { id }, data: { status, adminNote: note || null } })
  revalidatePath('/admin', 'layout')
}

export async function deleteSuggestion(form: FormData) {
  await requireAdmin()
  const id = String(form.get('id') ?? '')
  if (id) await prisma.suggestion.delete({ where: { id } }).catch(() => {})
  revalidatePath('/admin', 'layout')
}

/** Mark every unresolved error with this message (and source) as fixed. */
export async function resolveErrors(form: FormData) {
  await requireAdmin()
  const message = String(form.get('message') ?? '')
  const source = String(form.get('source') ?? '')
  if (message) await prisma.errorLog.updateMany({ where: { message, source, resolved: false }, data: { resolved: true } })
  revalidatePath('/admin', 'layout')
}

export async function clearResolvedErrors() {
  await requireAdmin()
  await prisma.errorLog.deleteMany({ where: { resolved: true } })
  revalidatePath('/admin', 'layout')
}

export async function signOutUser(form: FormData) {
  await requireAdmin()
  const id = String(form.get('id') ?? '')
  if (id) await prisma.session.deleteMany({ where: { userId: id } })
  revalidatePath('/admin/users')
}

/* ---------- Members: admin role and blocking ---------- */

async function targetUser(form: FormData) {
  const me = await requireAdmin()
  const id = String(form.get('id') ?? '')
  const user = id ? await prisma.user.findUnique({ where: { id } }) : null
  return { me, user }
}

export async function setUserRole(form: FormData) {
  const { me, user } = await targetUser(form)
  const role = form.get('role') === 'admin' ? 'admin' : 'member'
  // ADMIN_EMAILS owners stay admins whatever their role says, and nobody can demote themselves.
  if (!user || user.id === me.id || (role === 'member' && isAdminEmail(user.email))) return
  await prisma.user.update({ where: { id: user.id }, data: { role } })
  revalidatePath('/admin/users')
}

export async function setUserBlocked(form: FormData) {
  const { me, user } = await targetUser(form)
  if (!user || user.id === me.id || isAdminEmail(user.email)) return
  const block = form.get('block') === '1'
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { blockedAt: block ? new Date() : null, ...(block ? { role: 'member' } : {}) } }),
    ...(block ? [prisma.session.deleteMany({ where: { userId: user.id } }), prisma.comment.updateMany({ where: { userId: user.id }, data: { hidden: true } })] : []),
  ])
  revalidatePath('/admin/users')
}

/* ---------- Suggestions: reply by email ---------- */

export async function replySuggestion(_: unknown, form: FormData): Promise<{ ok?: string; error?: string }> {
  await requireAdmin()
  const id = String(form.get('id') ?? '')
  const reply = String(form.get('reply') ?? '').trim()
  if (reply.length < 2) return { error: 'Write a reply first.' }
  if (reply.length > 5000) return { error: 'Keep it under 5,000 characters.' }
  const item = await prisma.suggestion.findUnique({ where: { id } })
  if (!item?.email) return { error: 'This suggestion has no email to reply to.' }
  if (!emailEnabled()) return { error: 'Email isn’t set up yet — add RESEND_API_KEY in Vercel.' }
  const first = item.name?.split(' ')[0]
  const html = layout('A reply from Afterhours', [
    `<p style="margin:0 0 14px">Hi${first ? ` ${escapeHtml(first)}` : ''},</p>`,
    `<div style="margin:0 0 18px;white-space:pre-wrap">${escapeHtml(reply)}</div>`,
    `<p style="margin:18px 0 6px;font-size:13px;color:#686865">You wrote:</p>`,
    `<blockquote style="margin:0;padding:10px 14px;border-left:3px solid #e7e7e3;color:#686865;font-size:14px;white-space:pre-wrap">${escapeHtml(item.message)}</blockquote>`,
  ].join(''))
  const admins = adminEmails()
  const sent = await sendEmail({ to: item.email, subject: 'Re: your Afterhours suggestion', html, text: `${reply}\n\n— You wrote: ${item.message}`, ...(admins[0] ? { replyTo: admins[0] } : {}) })
  if (!sent.ok) return { error: `Couldn’t send: ${sent.error ?? 'unknown error'}` }
  await prisma.suggestion.update({ where: { id }, data: { reply, repliedAt: new Date(), status: item.status === 'new' ? 'planned' : item.status } })
  revalidatePath('/admin', 'layout')
  return { ok: 'Reply sent.' }
}

/* ---------- Email alerts ---------- */

export async function saveAlerts(form: FormData) {
  await requireAdmin()
  await saveAlertPrefs({ errors: form.get('errors') === 'on', suggestions: form.get('suggestions') === 'on', weekly: form.get('weekly') === 'on' })
  revalidatePath('/admin/settings')
}

export async function sendReportNow(): Promise<{ ok?: string; error?: string }> {
  await requireAdmin()
  if (!emailEnabled()) return { error: 'Email isn’t set up yet — add RESEND_API_KEY in Vercel.' }
  const result = await sendWeeklyReport()
  return result.ok ? { ok: 'Report sent — check your inbox.' } : { error: result.error ?? 'Could not send.' }
}

/* ---------- Comments ---------- */

export async function moderateComment(form: FormData) {
  await requireAdmin()
  const id = String(form.get('id') ?? '')
  const action = String(form.get('action') ?? '')
  if (!id) return
  if (action === 'delete') await prisma.comment.delete({ where: { id } }).catch(() => {})
  else await prisma.comment.update({ where: { id }, data: { hidden: action === 'hide' } }).catch(() => {})
  revalidatePath('/admin/comments')
}
