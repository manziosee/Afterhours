import { NextResponse } from 'next/server'
import { getAllScoreboards } from '@/lib/live/sports'
import { checkScoreAlerts } from '@/lib/server/score-alerts'

export const dynamic = 'force-dynamic'

/**
 * Check followed teams' games and send score alerts. Visitors loading scores also trigger this, but
 * for alerts when nobody is on the site, ping this URL every minute from a free scheduler
 * (e.g. cron-job.org) with `Authorization: Bearer $CRON_SECRET` or `?key=$CRON_SECRET`.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  const given = request.headers.get('authorization')?.replace(/^Bearer /, '') ?? new URL(request.url).searchParams.get('key')
  if (!secret || given !== secret) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json(await checkScoreAlerts(await getAllScoreboards()))
}
