/** Date ranges for the dashboard, in the admin's timezone (ADMIN_TIMEZONE, default Africa/Kigali). */

export const TIMEZONE = process.env.ADMIN_TIMEZONE || 'Africa/Kigali'

export const RANGES = {
  today: 'Today',
  yesterday: 'Yesterday',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
} as const
export type RangeKey = keyof typeof RANGES

export type Range = {
  key: RangeKey
  label: string
  start: Date
  end: Date
  prevStart: Date
  prevEnd: Date
  bucket: 'hour' | 'day'
  /** Bucket keys (local time) for the current and previous period, aligned by index. */
  keys: string[]
  prevKeys: string[]
  /** Short axis labels for each bucket. */
  labels: string[]
  /** How many current buckets have happened yet (later hours of today are left blank). */
  filled: number
}

function offsetMinutes(date: Date, timeZone = TIMEZONE) {
  const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' }).formatToParts(date).find((part) => part.type === 'timeZoneName')?.value ?? 'GMT'
  const match = name.match(/GMT([+-])(\d{2}):?(\d{2})?/)
  if (!match) return 0
  return (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3] ?? 0))
}

function localParts(date: Date) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(date).map((part) => [part.type, part.value]))
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day), hour: Number(parts.hour) }
}

/** Midnight (local) `daysAgo` days before today, as a UTC instant. */
export function startOfLocalDay(daysAgo = 0, now = new Date()) {
  const { year, month, day } = localParts(now)
  const guess = new Date(Date.UTC(year, month - 1, day - daysAgo))
  return new Date(guess.getTime() - offsetMinutes(guess) * 60_000)
}

/** Same key format as the SQL buckets: "YYYY-MM-DD HH" for hours, "YYYY-MM-DD" for days. */
export function bucketKey(date: Date, bucket: 'hour' | 'day') {
  const { year, month, day, hour } = localParts(date)
  const ymd = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  return bucket === 'day' ? ymd : `${ymd} ${String(hour).padStart(2, '0')}`
}

function bucketKeys(start: Date, end: Date, bucket: 'hour' | 'day') {
  const keys: string[] = []
  for (let time = start.getTime(); time < end.getTime(); time += 3_600_000) {
    const key = bucketKey(new Date(time), bucket)
    if (keys[keys.length - 1] !== key) keys.push(key)
  }
  return keys
}

const dayLabel = new Intl.DateTimeFormat('en', { timeZone: 'UTC', month: 'short', day: 'numeric' })

export function getRange(value: string | undefined): Range {
  const key: RangeKey = value && value in RANGES ? (value as RangeKey) : '7d'
  const now = new Date()
  const today = startOfLocalDay(0, now)
  let start: Date, end: Date, prevStart: Date, prevEnd: Date
  switch (key) {
    case 'today':
      start = today; end = now
      prevStart = startOfLocalDay(1, now); prevEnd = new Date(prevStart.getTime() + (now.getTime() - today.getTime()))
      break
    case 'yesterday':
      start = startOfLocalDay(1, now); end = today
      prevStart = startOfLocalDay(2, now); prevEnd = start
      break
    default: {
      const days = key === '7d' ? 7 : key === '30d' ? 30 : 90
      start = startOfLocalDay(days - 1, now); end = now
      prevStart = startOfLocalDay(days * 2 - 1, now); prevEnd = start
    }
  }
  const bucket = key === 'today' || key === 'yesterday' ? 'hour' : 'day'
  // Hourly views always show the whole day so today and yesterday line up hour by hour.
  const keys = bucket === 'hour' ? bucketKeys(start, new Date(start.getTime() + 86_400_000), 'hour') : bucketKeys(start, end, 'day')
  const prevKeys = bucket === 'hour' ? bucketKeys(prevStart, new Date(prevStart.getTime() + 86_400_000), 'hour') : bucketKeys(prevStart, prevEnd, 'day')
  const labels = keys.map((bucketValue) => bucket === 'hour' ? `${bucketValue.slice(11)}:00` : dayLabel.format(new Date(`${bucketValue}T00:00:00Z`)))
  const filled = key === 'today' ? keys.indexOf(bucketKey(now, 'hour')) + 1 || keys.length : keys.length
  return { key, label: RANGES[key], start, end, prevStart, prevEnd, bucket, keys, prevKeys, labels, filled }
}

/** Fill a series of { key, n } rows into an array aligned with `keys`. */
export function align(keys: string[], rows: Array<{ k: string; n: number }>) {
  const map = new Map(rows.map((row) => [row.k, Number(row.n)]))
  return keys.map((key) => map.get(key) ?? 0)
}
