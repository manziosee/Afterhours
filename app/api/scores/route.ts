import { NextResponse } from 'next/server'
import { getAllScoreboards } from '@/lib/live/sports'

export const revalidate = 30

export async function GET() {
  const boards = await getAllScoreboards()
  return NextResponse.json(boards, { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } })
}
