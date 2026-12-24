'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { dbEnabled, prisma } from '@/lib/db'
import { createSession, destroySession, endOtherSessions, getCurrentUser, hashPassword, isAdmin, isAdminEmail, verifyPassword } from '@/lib/auth'
import { getRequestInfo } from '@/lib/server/request-info'
import { background, logError } from '@/lib/server/log'
import { absoluteUrl, CATEGORIES } from '@/lib/site'
import { button, emailEnabled, escapeHtml, layout, sendEmail } from '@/lib/server/email'
import { createHash, randomBytes } from 'node:crypto'

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')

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
  let signedIn: { email: string; role: string } | null = null
  try {
    const since = new Date(Date.now() - 15 * 60_000)
    const failures = await prisma.loginEvent.count({ where: { kind: 'failed', createdAt: { gte: since }, OR: [{ email }, ...(info.ip ? [{ ip: info.ip }] : [])] } })
    if (failures >= 8) return { error: 'Too many attempts. Wait 15 minutes and try again.', fields }

    const user = await prisma.user.findUnique({ where: { email } })
    if (user?.blockedAt) return { error: 'This account has been blocked. Contact us if you think this is a mistake.', fields }
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      await prisma.loginEvent.create({ data: { kind: 'failed', email, userId: user?.id, ip: info.ip, country: info.country, userAgent: info.userAgent } })
      return { error: 'That email and password don’t match.', fields }
    }
    signedIn = await prisma.user.update({ where: { id: user.id }, data: { loginCount: { increment: 1 }, lastLoginAt: new Date(), lastSeenAt: new Date() } })
    await prisma.loginEvent.create({ data: { kind: 'login', email, userId: user.id, ip: info.ip, country: info.country, userAgent: info.userAgent } })
    await createSession(user.id, info)
  } catch (error) {
    logError({ source: 'api', message: `Sign-in failed: ${(error as Error).message}`, path: '/login' })
    return { error: OFFLINE, fields }
  }
  redirect(safeNext(form.get('next'), isAdmin(signedIn) ? '/admin' : '/account'))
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
    const created = await prisma.suggestion.create({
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
    background(async () => (await import('@/lib/server/alerts')).alertSuggestion(created))
  } catch (error) {
    logError({ source: 'api', message: `Suggestion failed: ${(error as Error).message}`, path: '/suggest' })
    return { error: OFFLINE, fields }
  }
  return { ok: 'Thank you! Your suggestion reached the team.' }
}

// ── Forgot password ─────────────────────────────────────────────────────────

const RESET_MINUTES = 60

export async function requestPasswordReset(_state: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get('email') ?? '').trim().toLowerCase()
  const fields = { email }
  if (!dbEnabled) return { error: OFFLINE, fields }
  if (!z.string().email().safeParse(email).success) return { error: 'Enter the email you joined with.', fields }
  const sentMessage = { ok: `If ${email} has an account, a link to choose a new password is on its way. It works for ${RESET_MINUTES} minutes. Check your spam folder too.` }
  if (!emailEnabled()) return { error: 'Password reset by email isn’t switched on yet. Please contact the team through the Suggest page.', fields }
  try {
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user || user.blockedAt) return sentMessage
    const recent = await prisma.passwordReset.count({ where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 3_600_000) } } })
    if (recent >= 3) return sentMessage
    const token = randomBytes(32).toString('base64url')
    await prisma.passwordReset.create({ data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + RESET_MINUTES * 60_000) } })
    const link = absoluteUrl(`/reset?token=${token}`)
    const result = await sendEmail({
      to: email,
      subject: 'Choose a new Afterhours password',
      html: layout('Choose a new password', `<h1 style="font-size:24px;margin:0 0 12px">Hi ${escapeHtml(user.name.split(' ')[0])},</h1><p>Someone (hopefully you) asked to reset the password for this account. Click below to choose a new one. The link works once, for the next ${RESET_MINUTES} minutes.</p><p style="margin:24px 0">${button(link, 'Choose a new password')}</p><p style="font-size:13px;color:#686865">If you didn't ask for this, ignore this email — your password won't change.</p>`),
      text: `Choose a new Afterhours password: ${link}\n\nThe link works once, for ${RESET_MINUTES} minutes. If you didn't ask for this, ignore this email.`,
    })
    if (!result.ok) return { error: 'We couldn’t send the email just now. Please try again in a few minutes.', fields }
  } catch (error) {
    logError({ source: 'api', message: `Password reset request failed: ${(error as Error).message}`, path: '/forgot' })
    return { error: OFFLINE, fields }
  }
  return sentMessage
}

export async function resetPassword(_state: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get('token') ?? '')
  const password = String(form.get('password') ?? '')
  const confirm = String(form.get('confirm') ?? '')
  if (password.length < 8) return { error: 'Use at least 8 characters for your new password.' }
  if (password.length > 200) return { error: 'That password is too long.' }
  if (password !== confirm) return { error: 'The two passwords don’t match.' }
  const reset = token ? await prisma.passwordReset.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } }) : null
  if (!reset || reset.usedAt || reset.expiresAt < new Date() || reset.user.blockedAt) {
    return { error: 'This link has expired or was already used. Ask for a new one.' }
  }
  const info = await getRequestInfo()
  await prisma.$transaction([
    prisma.user.update({ where: { id: reset.userId }, data: { passwordHash: await hashPassword(password), loginCount: { increment: 1 }, lastLoginAt: new Date() } }),
    prisma.passwordReset.updateMany({ where: { userId: reset.userId, usedAt: null }, data: { usedAt: new Date() } }),
    prisma.session.deleteMany({ where: { userId: reset.userId } }),
    prisma.loginEvent.create({ data: { kind: 'login', email: reset.user.email, userId: reset.userId, ip: info.ip, country: info.country, userAgent: info.userAgent } }),
  ])
  await createSession(reset.userId, info)
  redirect(isAdmin(reset.user) ? '/admin/settings?reset=1' : '/account?reset=1')
}
