const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const whole = new Intl.NumberFormat('en')

export const num = (value: number) => (Math.abs(value) >= 10_000 ? compact.format(value) : whole.format(Math.round(value)))

export function bytes(value: number) {
  if (value < 1024) return `${Math.round(value)} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let size = value / 1024
  let unit = 0
  while (size >= 1024 && unit < units.length - 1) { size /= 1024; unit++ }
  return `${size.toFixed(size >= 100 ? 0 : 1)} ${units[unit]}`
}

export function duration(seconds: number | null | undefined) {
  if (!seconds || seconds < 1) return '—'
  if (seconds < 60) return `${Math.round(seconds)}s`
  const minutes = Math.floor(seconds / 60)
  return `${minutes}m ${String(Math.round(seconds % 60)).padStart(2, '0')}s`
}

/** Percent change from the previous period; null when there is nothing to compare with. */
export function change(current: number, previous: number) {
  if (!previous) return current ? null : 0
  return ((current - previous) / previous) * 100
}

export const pct = (part: number, total: number) => (total ? (part / total) * 100 : 0)

const ago = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
export function timeAgo(date: Date | string | null | undefined) {
  if (!date) return 'never'
  const seconds = (new Date(date).getTime() - Date.now()) / 1000
  const abs = Math.abs(seconds)
  if (abs < 60) return 'just now'
  if (abs < 3600) return ago.format(Math.round(seconds / 60), 'minute')
  if (abs < 86_400) return ago.format(Math.round(seconds / 3600), 'hour')
  if (abs < 2_592_000) return ago.format(Math.round(seconds / 86_400), 'day')
  return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(date))
}

export function dateTime(date: Date | string) {
  return new Intl.DateTimeFormat('en', { timeZone: process.env.ADMIN_TIMEZONE || 'Africa/Kigali', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(date))
}

const regionNames = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null
export function countryName(code: string | null | undefined) {
  if (!code || code === 'Unknown') return 'Unknown'
  try { return regionNames?.of(code.toUpperCase()) ?? code } catch { return code }
}
export function flag(code: string | null | undefined) {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return '🌐'
  return String.fromCodePoint(...[...code.toUpperCase()].map((char) => 0x1f1a5 + char.charCodeAt(0)))
}
