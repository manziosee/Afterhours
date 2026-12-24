import { NextResponse } from 'next/server'
import { getCurrentUser, isAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'
const WINDOW = 5 * 60_000

/** Readers active in the last 5 minutes: each visitor's latest page, where they are, and what they're on. */
export async function GET() {
  const user = await getCurrentUser()
  if (!isAdmin(user)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const since = new Date(Date.now() - WINDOW)
  const [views, last30] = await Promise.all([
    prisma.pageView.findMany({
      where: { createdAt: { gte: since } },
      orderBy: { createdAt: 'desc' },
      distinct: ['visitorId'],
      take: 300,
      select: { visitorId: true, path: true, title: true, section: true, country: true, city: true, latitude: true, longitude: true, device: true, channel: true, referrerHost: true, userId: true, createdAt: true },
    }),
    prisma.$queryRaw<{ m: Date; n: bigint }[]>`
      SELECT date_trunc('minute', created_at) AS m, COUNT(DISTINCT visitor_id) AS n
      FROM page_views WHERE created_at >= now() - interval '30 minutes'
      GROUP BY 1 ORDER BY 1`,
  ])
  const minutes = Array.from({ length: 30 }, (_, i) => {
    const t = new Date(Math.floor(Date.now() / 60_000) * 60_000 - (29 - i) * 60_000)
    return { t: t.toISOString(), n: Number(last30.find((row) => new Date(row.m).getTime() === t.getTime())?.n ?? 0) }
  })
  return NextResponse.json({
    now: new Date().toISOString(),
    readers: views.map(({ visitorId, userId, ...rest }) => ({ id: visitorId.slice(0, 8), member: Boolean(userId), ...rest })),
    minutes,
  }, { headers: { 'Cache-Control': 'private, no-store' } })
}
