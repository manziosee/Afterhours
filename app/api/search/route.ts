import { NextResponse } from 'next/server'
import { globalSearch } from '@/lib/search'

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('q') ?? ''
  const response = await globalSearch(query.slice(0, 80))
  return NextResponse.json(response, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600' } })
}
