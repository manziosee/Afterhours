import { NextResponse } from 'next/server'
import { getAllScoreboards } from '@/lib/live/sports'
import { background } from '@/lib/server/log'
import { checkScoreAlerts } from '@/lib/server/score-alerts'

export const revalidate = 30

export async function GET() {
  const boards = await getAllScoreboards()
  // Every refresh of the scores doubles as a check for score alerts (throttled site-wide).
  if (process.env.NEXT_PHASE !== 'phase-production-build') background(() => checkScoreAlerts(boards))
  return NextResponse.json(boards, { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } })
}
