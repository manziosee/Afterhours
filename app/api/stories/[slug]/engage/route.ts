import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getCurrentUser, isAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getStory } from '@/lib/content'
import { getRequestInfo } from '@/lib/server/request-info'

export const REACTIONS = ['❤️', '🔥', '👏', '😂', '🤯'] as const
const noStore = { 'Cache-Control': 'private, no-store' }
type Params = { params: Promise<{ slug: string }> }

async function payload(slug: string, visitorId: string | null, userId: string | null) {
  const [counts, mine, comments, saved] = await Promise.all([
    prisma.reaction.groupBy({ by: ['emoji'], where: { storySlug: slug }, _count: { _all: true } }),
    visitorId ? prisma.reaction.findMany({ where: { storySlug: slug, visitorId }, select: { emoji: true } }) : [],
    prisma.comment.findMany({ where: { storySlug: slug, hidden: false }, orderBy: { createdAt: 'asc' }, take: 200, include: { user: { select: { name: true } } } }),
    userId ? prisma.savedItem.findUnique({ where: { userId_kind_key: { userId, kind: 'story', key: slug } } }) : null,
  ])
  return {
    reactions: Object.fromEntries(REACTIONS.map((emoji) => [emoji, counts.find((row) => row.emoji === emoji)?._count._all ?? 0])),
    mine: mine.map((row) => row.emoji),
    comments: comments.map((comment) => ({ id: comment.id, name: comment.user.name, body: comment.body, createdAt: comment.createdAt, mine: comment.userId === userId })),
    saved: Boolean(saved),
  }
}

export async function GET(request: Request, { params }: Params) {
  const { slug } = await params
  const user = await getCurrentUser()
  const visitorId = new URL(request.url).searchParams.get('v')
  return NextResponse.json({ ...(await payload(slug, visitorId, user?.id ?? null)), user: user ? { name: user.name } : null }, { headers: noStore })
}

const action = z.discriminatedUnion('action', [
  z.object({ action: z.literal('react'), emoji: z.enum(REACTIONS), visitorId: z.string().min(8).max(64) }),
  z.object({ action: z.literal('comment'), body: z.string().trim().min(2, 'Write a little more.').max(1000, 'Keep it under 1,000 characters.') }),
  z.object({ action: z.literal('delete-comment'), id: z.string().max(40) }),
])

export async function POST(request: Request, { params }: Params) {
  const { slug } = await params
  const story = await getStory(slug)
  if (!story || story.data.status !== 'published') return NextResponse.json({ error: 'Story not found.' }, { status: 404 })
  const parsed = action.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request.' }, { status: 400 })
  const user = await getCurrentUser()
  const input = parsed.data

  if (input.action === 'react') {
    if ((await getRequestInfo()).isBot) return NextResponse.json({ ok: true })
    const existing = await prisma.reaction.findUnique({ where: { storySlug_emoji_visitorId: { storySlug: slug, emoji: input.emoji, visitorId: input.visitorId } } })
    if (existing) await prisma.reaction.delete({ where: { id: existing.id } })
    else await prisma.reaction.create({ data: { storySlug: slug, emoji: input.emoji, visitorId: input.visitorId } })
    return NextResponse.json(await payload(slug, input.visitorId, user?.id ?? null), { headers: noStore })
  }

  if (!user) return NextResponse.json({ error: 'Sign in to comment.' }, { status: 401 })
  if (input.action === 'comment') {
    const recent = await prisma.comment.count({ where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 10 * 60_000) } } })
    if (recent >= 5) return NextResponse.json({ error: 'You’re commenting fast — wait a few minutes.' }, { status: 429 })
    await prisma.comment.create({ data: { storySlug: slug, userId: user.id, body: input.body } })
  } else {
    await prisma.comment.deleteMany({ where: { id: input.id, ...(isAdmin(user) ? {} : { userId: user.id }) } })
  }
  return NextResponse.json(await payload(slug, null, user.id), { headers: noStore })
}
