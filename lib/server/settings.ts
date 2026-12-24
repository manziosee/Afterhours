import { prisma } from '@/lib/db'

export async function getSetting(key: string) {
  return (await prisma.setting.findUnique({ where: { key } }).catch(() => null))?.value ?? null
}

export async function setSetting(key: string, value: string) {
  await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } })
}

/** True at most once per `minutes` for this key (shared across all servers through the database). */
export async function throttle(key: string, minutes: number) {
  const last = await getSetting(key)
  if (last && Date.now() - Number(last) < minutes * 60_000) return false
  await setSetting(key, String(Date.now()))
  return true
}
