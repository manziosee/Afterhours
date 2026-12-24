import { after } from 'next/server'
import { dbEnabled, prisma } from '@/lib/db'

/** Run a database write after the response is sent; never let it break the page. */
export function background(task: () => Promise<unknown>) {
  if (!dbEnabled) return
  const run = () => task().catch(() => {})
  try {
    after(run)
  } catch {
    void run()
  }
}

const recent = new Map<string, number>()

/** Record a failure for the dashboard. The same message from the same place is stored at most once every 10 minutes per server. */
export function logError(entry: { source: 'server' | 'client' | 'feed' | 'api'; message: string; detail?: string | null; path?: string | null; digest?: string | null }) {
  const key = `${entry.source}|${entry.path ?? ''}|${entry.message.slice(0, 120)}`
  const now = Date.now()
  if ((recent.get(key) ?? 0) > now - 10 * 60_000) return
  recent.set(key, now)
  if (recent.size > 500) recent.clear()
  background(async () => {
    await prisma.errorLog.create({
      data: {
        source: entry.source,
        message: entry.message.slice(0, 500),
        detail: entry.detail?.slice(0, 4000) ?? null,
        path: entry.path?.slice(0, 500) ?? null,
        digest: entry.digest ?? null,
      },
    })
    // Email the admins about problems with the site itself (throttled to one an hour).
    if (entry.source !== 'feed' && !entry.message.startsWith('Newsletter batch failed')) await (await import('./alerts')).alertError(entry)
  })
}
