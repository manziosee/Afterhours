import { NextResponse } from 'next/server'
import { globalSearch } from '@/lib/search'

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('q') ?? ''
  const response = await globalSearch(query.slice(0, 80))
  // If a source failed (no news or no answer), don't keep that result around: try again on the next visit.
  const complete = response.news.length > 0 && Boolean(response.knowledge)
  // A team that is playing now (or due to start) needs fresh scores.
  const soon = response.games && (response.games.live || (response.games.next && Date.parse(response.games.next.date) - Date.now() < 30 * 60_000))
  return NextResponse.json(response, { headers: { 'Cache-Control': complete && !soon ? 'public, s-maxage=300, stale-while-revalidate=600' : 'public, s-maxage=30' } })
}
