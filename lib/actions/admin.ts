'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'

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
