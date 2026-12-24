import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { dbEnabled, prisma } from '@/lib/db'
import type { RequestInfo } from '@/lib/server/request-info'

const scrypt = promisify(scryptCallback) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>

export const SESSION_COOKIE = 'ah_session'
const SESSION_DAYS = 30

// ── Passwords ───────────────────────────────────────────────────────────────

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const hash = await scrypt(password.normalize('NFKC'), salt, 64)
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, salt, hash] = stored.split('$')
  if (scheme !== 'scrypt' || !salt || !hash) return false
  const expected = Buffer.from(hash, 'base64')
  const actual = await scrypt(password.normalize('NFKC'), Buffer.from(salt, 'base64'), expected.length)
  return timingSafeEqual(expected, actual)
}

// ── Sessions ────────────────────────────────────────────────────────────────

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

export async function createSession(userId: string, info: RequestInfo) {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000)
  await prisma.session.create({
    data: { tokenHash: hashToken(token), userId, expiresAt, ip: info.ip, country: info.country, userAgent: info.userAgent },
  })
  const jar = await cookies()
  jar.set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', expires: expiresAt })
}

export async function destroySession() {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (token) await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } }).catch(() => {})
  jar.delete(SESSION_COOKIE)
}

/** Remove every session for this user except the one making the request. */
export async function endOtherSessions(userId: string) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  await prisma.session.deleteMany({ where: { userId, ...(token ? { NOT: { tokenHash: hashToken(token) } } : {}) } })
}

/** The signed-in user for this request, or null. Cached per request. */
export const getCurrentUser = cache(async () => {
  if (!dbEnabled) return null
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null
  try {
    const session = await prisma.session.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } })
    if (!session || session.expiresAt < new Date() || session.user.blockedAt) return null
    const { passwordHash: _passwordHash, ...user } = session.user
    return user
  } catch {
    return null
  }
})

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>

// ── Admin ───────────────────────────────────────────────────────────────────

/** Admins are listed by email in ADMIN_EMAILS (comma separated). They sign up like anyone else. */
/** Accepts ADMIN_EMAILS or ADMIN_EMAIL, separated by commas, semicolons or spaces, with or without quotes. */
export function adminEmails() {
  return `${process.env.ADMIN_EMAILS ?? ''},${process.env.ADMIN_EMAIL ?? ''}`
    .split(/[\s,;]+/)
    .map((value) => value.replace(/^["'<]+|["'>]+$/g, '').trim().toLowerCase())
    .filter((value) => value.includes('@'))
}

export function isAdminEmail(email: string | null | undefined) {
  if (!email) return false
  return adminEmails().includes(email.trim().toLowerCase())
}

/** Admins are the emails in ADMIN_EMAILS (owners, can't be removed from the dashboard) plus members made admin in the dashboard. */
export function isAdmin(user: { email: string; role?: string | null } | null | undefined) {
  return Boolean(user && (isAdminEmail(user.email) || user.role === 'admin'))
}

export async function requireAdmin() {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/admin')
  if (!isAdmin(user)) redirect('/account?admin=denied')
  return user
}
