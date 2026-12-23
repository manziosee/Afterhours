'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { dbEnabled, prisma } from '@/lib/db'
import { createSession, destroySession, endOtherSessions, getCurrentUser, hashPassword, isAdminEmail, verifyPassword } from '@/lib/auth'
import { getRequestInfo } from '@/lib/server/request-info'
import { logError } from '@/lib/server/log'
import { CATEGORIES } from '@/lib/site'

export type FormState = { error?: string; ok?: string; fields?: Record<string, string> }

const OFFLINE = 'Accounts are offline right now. Please try again in a few minutes.'

/** Only allow redirects back into this site. */
function safeNext(value: FormDataEntryValue | null, fallback: string) {
  const next = typeof value === 'string' ? value : ''
  return next.startsWith('/') && !next.startsWith('//') ? next : fallback
}

const favoritesFrom = (form: FormData) => form.getAll('favorites').map(String).filter((value) => (CATEGORIES as readonly string[]).includes(value))

const joinSchema = z.object({
  name: z.string().trim().min(2, 'Tell us your name.').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(254),
  password: z.string().min(8, 'Use at least 8 characters for your password.').max(200),
})

export async function join(_state: FormState, form: FormData): Promise<FormState> {
  const fields = { name: String(form.get('name') ?? ''), email: String(form.get('email') ?? '') }
  if (form.get('website')) return { ok: 'Welcome!' } // bots fill the hidden field
  if (!dbEnabled) return { error: OFFLINE, fields }
  const parsed = joinSchema.safeParse({ ...fields, password: form.get('password') })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, fields }
  const { name, email, password } = parsed.data
  const info = await getRequestInfo()
  try {
    if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
      return { error: 'That email already has an account. Sign in instead.', fields }
    }
    const newsletter = form.get('newsletter') === 'on'
    const user = await prisma.user.create({
      data: { name, email, passwordHash: await hashPassword(password), favorites: favoritesFrom(form), newsletter, country: info.country, loginCount: 1, lastLoginAt: new Date(), lastSeenAt: new Date() },
    })
    if (newsletter) await prisma.newsletterSubscriber.upsert({ where: { email }, update: {}, create: { email, source: 'account' } })
    await prisma.loginEvent.create({ data: { kind: 'register', email, userId: user.id, ip: info.ip, country: info.country, userAgent: info.userAgent } })
    await createSession(user.id, info)
  } catch (error) {
    logError({ source: 'api', message: `Sign-up failed: ${(error as Error).message}`, path: '/join' })
    return { error: OFFLINE, fields }
  }
  redirect(safeNext(form.get('next'), isAdminEmail(email) ? '/admin' : '/account?welcome=1'))
}

export async function login(_state: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get('email') ?? '').trim().toLowerCase()
  const password = String(form.get('password') ?? '')
  const fields = { email }
  if (!dbEnabled) return { error: OFFLINE, fields }
  if (!email || !password) return { error: 'Enter your email and password.', fields }
  const info = await getRequestInfo()
  try {
    const since = new Date(Date.now() - 15 * 60_000)
    const failures = await prisma.loginEvent.count({ where: { kind: 'failed', createdAt: { gte: since }, OR: [{ email }, ...(info.ip ? [{ ip: info.ip }] : [])] } })
    if (failures >= 8) return { error: 'Too many attempts. Wait 15 minutes and try again.', fields }

    const user = await prisma.user.findUnique({ where: { email } })
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      await prisma.loginEvent.create({ data: { kind: 'failed', email, userId: user?.id, ip: info.ip, country: info.country, userAgent: info.userAgent } })
      return { error: 'That email and password don’t match.', fields }
    }
    await prisma.user.update({ where: { id: user.id }, data: { loginCount: { increment: 1 }, lastLoginAt: new Date(), lastSeenAt: new Date() } })
    await prisma.loginEvent.create({ data: { kind: 'login', email, userId: user.id, ip: info.ip, country: info.country, userAgent: info.userAgent } })
    await createSession(user.id, info)
  } catch (error) {
    logError({ source: 'api', message: `Sign-in failed: ${(error as Error).message}`, path: '/login' })
    return { error: OFFLINE, fields }
  }
  redirect(safeNext(form.get('next'), isAdminEmail(email) ? '/admin' : '/account'))
}

export async function logout() {
  const user = await getCurrentUser()
  if (user) {
    const info = await getRequestInfo()
    await prisma.loginEvent.create({ data: { kind: 'logout', email: user.email, userId: user.id, ip: info.ip, country: info.country, userAgent: info.userAgent } }).catch(() => {})
  }
  await destroySession()
  redirect('/')
}

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Tell us your name.').max(80),
  bio: z.string().trim().max(280, 'Keep your bio under 280 characters.'),
})

export async function updateProfile(_state: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/account')
  const parsed = profileSchema.safeParse({ name: form.get('name') ?? '', bio: form.get('bio') ?? '' })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }
  const newsletter = form.get('newsletter') === 'on'
  await prisma.user.update({ where: { id: user.id }, data: { name: parsed.data.name, bio: parsed.data.bio || null, favorites: favoritesFrom(form), newsletter } })
  if (newsletter) await prisma.newsletterSubscriber.upsert({ where: { email: user.email }, update: {}, create: { email: user.email, source: 'account' } })
  else await prisma.newsletterSubscriber.deleteMany({ where: { email: user.email } })
  revalidatePath('/account')
  return { ok: 'Saved.' }
}

export async function changePassword(_state: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/account')
  const current = String(form.get('current') ?? '')
  const next = String(form.get('password') ?? '')
  const confirm = String(form.get('confirm') ?? '')
  if (next.length < 8) return { error: 'Use at least 8 characters for your new password.' }
  if (next.length > 200) return { error: 'That password is too long.' }
  if (next !== confirm) return { error: 'The two new passwords don’t match.' }
  if (next === current) return { error: 'Choose a password that is different from your current one.' }
  try {
    const record = await prisma.user.findUnique({ where: { id: user.id } })
    if (!record || !(await verifyPassword(current, record.passwordHash))) return { error: 'Your current password is not right.' }
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next) } })
    // Sign out every other device; this one stays signed in.
    await endOtherSessions(user.id)
  } catch (error) {
    logError({ source: 'api', message: `Password change failed: ${(error as Error).message}`, path: '/account' })
    return { error: OFFLINE }
  }
  revalidatePath('/admin/settings')
  return { ok: 'Password changed. Other devices have been signed out.' }
}

export async function deleteAccount(_state: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  if (String(form.get('confirm') ?? '').trim().toLowerCase() !== 'delete') return { error: 'Type DELETE to confirm.' }
  await destroySession()
  await prisma.newsletterSubscriber.deleteMany({ where: { email: user.email } })
  await prisma.user.delete({ where: { id: user.id } })
  redirect('/?goodbye=1')
}

const suggestionSchema = z.object({
  category: z.enum(['Idea', 'Content', 'Bug', 'Other']),
  message: z.string().trim().min(10, 'Tell us a little more (at least 10 characters).').max(2000, 'Keep it under 2,000 characters.'),
  name: z.string().trim().max(80),
  email: z.union([z.literal(''), z.string().trim().toLowerCase().email('Enter a valid email address, or leave it empty.').max(254)]),
})

export async function sendSuggestion(_state: FormState, form: FormData): Promise<FormState> {
  const fields = { name: String(form.get('name') ?? ''), email: String(form.get('email') ?? ''), message: String(form.get('message') ?? ''), category: String(form.get('category') ?? 'Idea') }
  if (form.get('website')) return { ok: 'Thank you!' }
  if (!dbEnabled) return { error: OFFLINE, fields }
  const parsed = suggestionSchema.safeParse(fields)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, fields }
  const user = await getCurrentUser()
  const info = await getRequestInfo()
  try {
    const recent = await prisma.suggestion.count({ where: { createdAt: { gte: new Date(Date.now() - 3_600_000) }, ...(user ? { userId: user.id } : { country: info.country, email: parsed.data.email || null }) } })
    if (recent >= 10) return { error: 'Thanks — we have plenty from you this hour. Try again later.', fields }
    await prisma.suggestion.create({
      data: {
        category: parsed.data.category,
        message: parsed.data.message,
        name: parsed.data.name || user?.name || null,
        email: parsed.data.email || user?.email || null,
        userId: user?.id,
        page: safeNext(form.get('page'), '') || null,
        country: info.country,
      },
    })
  } catch (error) {
    logError({ source: 'api', message: `Suggestion failed: ${(error as Error).message}`, path: '/suggest' })
    return { error: OFFLINE, fields }
  }
  return { ok: 'Thank you! Your suggestion reached the team.' }
}
