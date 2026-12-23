import { NextResponse } from 'next/server'
import { getCurrentUser, isAdminEmail } from '@/lib/auth'

/** Who is signed in, for the header button on cached pages. */
export async function GET() {
  const user = await getCurrentUser()
  return NextResponse.json(user ? { name: user.name, admin: isAdminEmail(user.email) } : null, { headers: { 'Cache-Control': 'private, no-store' } })
}
