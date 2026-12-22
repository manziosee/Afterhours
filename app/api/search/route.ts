import { NextResponse } from 'next/server'
import { search } from '@/lib/search'

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('q') ?? ''
  const results = await search(query.slice(0, 80))
  return NextResponse.json({ query, results }, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600' } })
}
