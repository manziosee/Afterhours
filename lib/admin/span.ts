import { TIMEZONE, type Range } from './range'

const day = new Intl.DateTimeFormat('en', { timeZone: TIMEZONE, month: 'short', day: 'numeric' })

/** "Dec 17th – Dec 23rd" style label for the range picker. */
export function spanLabel(range: Range) {
  const last = new Date(range.end.getTime() - 1)
  const first = day.format(range.start)
  const end = day.format(last)
  return first === end ? first : `${first} – ${end}`
}
