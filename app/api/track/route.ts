import { createHash } from 'node:crypto'
import { cookies } from 'next/headers'
import { z } from 'zod'
import { dbEnabled, prisma } from '@/lib/db'
import { SESSION_COOKIE } from '@/lib/auth'
import { channelFor, hostOf, sectionForPath } from '@/lib/analytics/classify'
import { getRequestInfo } from '@/lib/server/request-info'
import { logError } from '@/lib/server/log'

const text = (max: number) => z.string().max(max * 4).transform((value) => value.slice(0, max))
const base = { visitorId: text(64), path: text(500) }

const schema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('pageview'),
    ...base,
    id: z.string().min(8).max(64),
    sessionId: text(64),
    title: text(300).optional(),
    articleSection: text(40).optional(),
    referrer: text(1000).optional(),
    utmSource: text(80).optional(),
    utmMedium: text(80).optional(),
    utmCampaign: text(120).optional(),
    bytes: z.number().int().min(0).max(500_000_000).optional(),
    loadMs: z.number().int().min(0).max(600_000).optional(),
  }),
  z.object({ type: z.literal('leave'), ...base, id: z.string().max(64), durationMs: z.number().min(0) }),
  z.object({ type: z.enum(['outbound', 'share', 'client_error']), ...base, target: text(2000).optional(), label: text(300).optional() }),
  z.object({ type: z.literal('search'), ...base, query: text(80), results: z.number().int().min(0).max(1000) }),
])

const noContent = () => new Response(null, { status: 204 })

export async function POST(request: Request) {
  if (!dbEnabled) return noContent()
  if (Number(request.headers.get('content-length') ?? 0) > 16_000) return noContent()

  let body: unknown
  try { body = JSON.parse(await request.text()) } catch { return noContent() }
  const parsed = schema.safeParse(body)
  if (!parsed.success) return noContent()
  const event = parsed.data

  const info = await getRequestInfo()
  if (info.isBot) return noContent()

  try {
    switch (event.type) {
      case 'pageview': {
        const ownHost = (request.headers.get('host') ?? '').split(':')[0].replace(/^www\./, '')
        const referrerHost = hostOf(event.referrer)
        const userId = await signedInUserId()
        await prisma.pageView.create({
          data: {
            id: event.id,
            visitorId: event.visitorId,
            sessionId: event.sessionId,
            userId,
            path: event.path,
            title: event.title?.replace(/\s+—\s+Afterhours$/, '') || null,
            section: sectionForPath(event.path, event.articleSection),
            referrer: event.referrer || null,
            referrerHost,
            channel: channelFor(referrerHost, ownHost, event.utmSource),
            utmSource: event.utmSource || null,
            utmMedium: event.utmMedium || null,
            utmCampaign: event.utmCampaign || null,
            country: info.country,
            city: info.city,
            latitude: info.latitude,
            longitude: info.longitude,
            device: info.device,
            browser: info.browser,
            os: info.os,
            bytes: event.bytes ?? 0,
            loadMs: event.loadMs ?? null,
          },
        })
        if (userId) await prisma.user.update({ where: { id: userId }, data: { lastSeenAt: new Date() } })
        break
      }
      case 'leave':
        await prisma.pageView.updateMany({ where: { id: event.id, visitorId: event.visitorId }, data: { durationMs: Math.min(Math.round(event.durationMs), 2 * 3_600_000) } })
        break
      case 'search': {
        const query = event.query.trim()
        if (query.length >= 2) {
          await prisma.searchQuery.create({ data: { query, normalized: query.toLowerCase().replace(/\s+/g, ' '), results: event.results, visitorId: event.visitorId, userId: await signedInUserId(), country: info.country } })
        }
        break
      }
      case 'client_error':
        logError({ source: 'client', message: event.label || 'Browser error', detail: `${event.target ?? ''}\n\n${info.browser} on ${info.os} (${info.device})`.trim(), path: event.path })
        break
      default:
        await prisma.event.create({ data: { type: event.type, visitorId: event.visitorId, path: event.path, target: event.target ?? null, targetHost: event.type === 'outbound' ? hostOf(event.target) : null, label: event.label ?? null, country: info.country } })
    }
  } catch (error) {
    logError({ source: 'api', message: `Tracking failed: ${(error as Error).message}`, path: '/api/track' })
  }
  return noContent()
}

async function signedInUserId() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null
  const session = await prisma.session.findUnique({ where: { tokenHash: createHash('sha256').update(token).digest('hex') }, select: { userId: true, expiresAt: true } }).catch(() => null)
  return session && session.expiresAt > new Date() ? session.userId : null
}
