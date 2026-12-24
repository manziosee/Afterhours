import { NextResponse } from 'next/server'
import { getCurrentUser, isAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'

const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
const MAX = 4 * 1024 * 1024

/** Admin image upload (story covers and pictures). The browser shrinks photos before sending them. */
export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!isAdmin(user)) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 })
  const form = await request.formData().catch(() => null)
  const file = form?.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: 'Choose an image.' }, { status: 400 })
  if (!TYPES.includes(file.type)) return NextResponse.json({ error: 'Use a JPG, PNG, WebP or GIF image.' }, { status: 400 })
  if (file.size > MAX) return NextResponse.json({ error: 'That image is over 4 MB. Try a smaller one.' }, { status: 413 })
  const media = await prisma.media.create({ data: { filename: file.name.slice(0, 200), mime: file.type, size: file.size, data: new Uint8Array(await file.arrayBuffer()) } })
  return NextResponse.json({ url: `/media/${media.id}` })
}
