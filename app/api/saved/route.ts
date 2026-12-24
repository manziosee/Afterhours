import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/db'

const item = z.object({
  kind: z.enum(['story', 'team']),
  key: z.string().min(1).max(120),
  label: z.string().min(1).max(200),
  href: z.string().max(500).optional(),
  image: z.string().max(1000).optional(),
  meta: z.string().max(200).optional(),
})
const noStore = { 'Cache-Control': 'private, no-store' }

/** A member's saved stories and followed teams. Signed-out visitors get 401 and keep using their browser's list. */
export async function GET(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json(null, { status: 401, headers: noStore })
  const kind = new URL(request.url).searchParams.get('kind')
  const items = await prisma.savedItem.findMany({ where: { userId: user.id, ...(kind ? { kind } : {}) }, orderBy: { createdAt: 'desc' }, take: 200 })
  return NextResponse.json(items.map(({ kind, key, label, href, image, meta, createdAt }) => ({ kind, key, label, href, image, meta, createdAt })), { headers: noStore })
}

/** Save one item, or several at once ({ items: [...] }) when a browser's list is merged into the account. */
export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Sign in to save.' }, { status: 401 })
  const body = await request.json().catch(() => null)
  const parsed = z.union([item, z.object({ items: z.array(item).max(100) })]).safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid item.' }, { status: 400 })
  const items = 'items' in parsed.data ? parsed.data.items : [parsed.data]
  if (await prisma.savedItem.count({ where: { userId: user.id } }) > 500) return NextResponse.json({ error: 'You have saved the maximum number of items.' }, { status: 400 })
  await prisma.savedItem.createMany({ data: items.map((entry) => ({ userId: user.id, ...entry })), skipDuplicates: true })
  return NextResponse.json({ ok: true }, { headers: noStore })
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
  const params = new URL(request.url).searchParams
  await prisma.savedItem.deleteMany({ where: { userId: user.id, kind: params.get('kind') ?? '', key: params.get('key') ?? '' } })
  return NextResponse.json({ ok: true }, { headers: noStore })
}
