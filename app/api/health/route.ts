import { NextResponse } from 'next/server'
import { adminEmails } from '@/lib/auth'
import { dbEnabled, prisma } from '@/lib/db'
import { emailKeyStatus } from '@/lib/server/email'

/** Quick setup check. Reports counts only, never emails or secrets. */
export async function GET() {
  const admins = adminEmails()
  let database: 'connected' | 'not configured' | 'error' = dbEnabled ? 'connected' : 'not configured'
  let adminAccounts = 0
  if (dbEnabled) {
    try {
      adminAccounts = admins.length ? await prisma.user.count({ where: { email: { in: admins } } }) : 0
    } catch {
      database = 'error'
    }
  }
  return NextResponse.json(
    { database, adminEmailsConfigured: admins.length, adminAccounts, cronSecret: Boolean(process.env.CRON_SECRET), emailKey: emailKeyStatus(), emailFromSet: Boolean(process.env.EMAIL_FROM?.trim()), environment: process.env.VERCEL_ENV ?? 'local', commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
