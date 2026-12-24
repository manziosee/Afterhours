import { NextResponse } from 'next/server'
import { getCurrentUser, isAdmin } from '@/lib/auth'

/** Who is signed in, for the header button on cached pages. */
export async function GET() {
  const user = await getCurrentUser()
  return NextResponse.json(user ? { id: user.id, name: user.name, admin: isAdmin(user), favorites: user.favorites } : null, { headers: { 'Cache-Control': 'private, no-store' } })
}
