import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth'
import { dbEnabled, prisma } from '@/lib/db'
import { vapidKeys } from '@/lib/server/push'

const noStore = { 'Cache-Control': 'private, no-store' }

/** The public key browsers need to subscribe. */
export async function GET() {
  if (!dbEnabled) return NextResponse.json({ error: 'Alerts are offline.' }, { status: 503 })
  return NextResponse.json({ publicKey: (await vapidKeys()).publicKey }, { headers: noStore })
}

const subscribe = z.object({
  subscription: z.object({ endpoint: z.string().url().max(1000), keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) }),
  teams: z.array(z.string().regex(/^[a-z0-9]+:[\w-]+$/).max(60)).max(60),
})

/** Save (or update the team list of) this browser's subscription. */
export async function POST(request: Request) {
  if (!dbEnabled) return NextResponse.json({ error: 'Alerts are offline.' }, { status: 503 })
  const parsed = subscribe.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid subscription.' }, { status: 400 })
  const { subscription, teams } = parsed.data
  const user = await getCurrentUser()
  const data = { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth, teams, ...(user ? { userId: user.id } : {}) }
  await prisma.pushSubscription.upsert({ where: { endpoint: subscription.endpoint }, update: data, create: { endpoint: subscription.endpoint, ...data } })
  return NextResponse.json({ ok: true }, { headers: noStore })
}

export async function DELETE(request: Request) {
  const body = await request.json().catch(() => null) as { endpoint?: string } | null
  if (body?.endpoint && dbEnabled) await prisma.pushSubscription.deleteMany({ where: { endpoint: body.endpoint } })
  return NextResponse.json({ ok: true }, { headers: noStore })
}
