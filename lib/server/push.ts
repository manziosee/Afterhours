import { generateVAPIDKeys, sendNotification } from 'web-push'
import { prisma } from '@/lib/db'
import { absoluteUrl, site } from '@/lib/site'
import { getSetting, setSetting } from './settings'

type Keys = { publicKey: string; privateKey: string }
let cached: Keys | null = null

/** VAPID keys from the environment, or generated once and kept in the database so nothing needs setting up. */
export async function vapidKeys(): Promise<Keys> {
  if (cached) return cached
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) return (cached = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY })
  const stored = await getSetting('vapid')
  if (stored) return (cached = JSON.parse(stored) as Keys)
  const keys = generateVAPIDKeys()
  await setSetting('vapid', JSON.stringify(keys))
  // Another server may have raced us; whatever is stored wins.
  return (cached = JSON.parse((await getSetting('vapid')) ?? JSON.stringify(keys)) as Keys)
}

export type PushMessage = { title: string; body: string; url?: string; tag?: string; icon?: string }

/** Send to many subscriptions; ones the browser has dropped (404/410) are deleted. */
export async function sendPush(subscriptions: { id: string; endpoint: string; p256dh: string; auth: string }[], message: PushMessage) {
  if (!subscriptions.length) return 0
  const keys = await vapidKeys()
  const options = { vapidDetails: { subject: process.env.VAPID_SUBJECT || absoluteUrl('/'), publicKey: keys.publicKey, privateKey: keys.privateKey }, TTL: 60 * 30, urgency: 'high' as const }
  const payload = JSON.stringify({ icon: '/pwa-icon/192', ...message, url: message.url ?? '/', site: site.name })
  const gone: string[] = []
  let sent = 0
  await Promise.all(subscriptions.map(async (sub) => {
    try {
      await sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload, options)
      sent++
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode
      if (status === 404 || status === 410) gone.push(sub.id)
    }
  }))
  if (gone.length) await prisma.pushSubscription.deleteMany({ where: { id: { in: gone } } })
  return sent
}
