import { notFound } from 'next/navigation'
import { getCurrentUser, isAdminEmail } from '@/lib/auth'
import { prisma } from '@/lib/db'

const cell = (value: unknown) => {
  const text = value instanceof Date ? value.toISOString() : Array.isArray(value) ? value.join('; ') : String(value ?? '')
  // Quote everything and defuse spreadsheet formulas.
  return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`
}
const csv = (rows: Array<Record<string, unknown>>, columns: string[]) => [columns.join(','), ...rows.map((row) => columns.map((column) => cell(row[column])).join(','))].join('\n')

export async function GET(_request: Request, { params }: { params: Promise<{ kind: string }> }) {
  const user = await getCurrentUser()
  if (!user || !isAdminEmail(user.email)) notFound()
  const { kind } = await params
  let body: string
  if (kind === 'users') {
    const users = await prisma.user.findMany({ orderBy: { createdAt: 'desc' }, select: { name: true, email: true, country: true, favorites: true, newsletter: true, loginCount: true, createdAt: true, lastLoginAt: true, lastSeenAt: true } })
    body = csv(users, ['name', 'email', 'country', 'favorites', 'newsletter', 'loginCount', 'createdAt', 'lastLoginAt', 'lastSeenAt'])
  } else if (kind === 'newsletter') {
    const subscribers = await prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: 'desc' } })
    body = csv(subscribers, ['email', 'source', 'createdAt'])
  } else {
    notFound()
  }
  const date = new Date().toISOString().slice(0, 10)
  return new Response(body, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="afterhours-${kind}-${date}.csv"`, 'Cache-Control': 'private, no-store' } })
}
