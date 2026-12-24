import { NextResponse } from 'next/server'
import { dbEnabled, prisma } from '@/lib/db'
import { maybeSendWeeklyReport } from '@/lib/server/alerts'
import { ensureDailyStory } from '@/lib/server/daily-story'

/** Nightly clean-up (see vercel.json), plus the Monday report email. Vercel sends `Authorization: Bearer $CRON_SECRET`. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!dbEnabled) return NextResponse.json({ skipped: 'no database' })
  const days = (count: number) => new Date(Date.now() - count * 86_400_000)
  const [feeds, errors, sessions, views, events] = await Promise.all([
    prisma.feedFetch.deleteMany({ where: { createdAt: { lt: days(30) } } }),
    prisma.errorLog.deleteMany({ where: { OR: [{ resolved: true, createdAt: { lt: days(30) } }, { createdAt: { lt: days(180) } }] } }),
    prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
    prisma.pageView.deleteMany({ where: { createdAt: { lt: days(400) } } }),
    prisma.event.deleteMany({ where: { createdAt: { lt: days(400) } } }),
  ])
  const weeklyReport = await maybeSendWeeklyReport().catch(() => false)
  const dailyStory = Boolean(await ensureDailyStory().catch(() => null))
  return NextResponse.json({ weeklyReport, dailyStory, feeds: feeds.count, errors: errors.count, sessions: sessions.count, views: views.count, events: events.count })
}
