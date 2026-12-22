import Link from 'next/link'
import type { WeekendSummary } from '@/lib/live/movies'

export function WeekendList({ weekends, current }: { weekends: WeekendSummary[]; current?: string }) {
  if (!weekends.length) return null
  return (
    <div className="data-card">
      <div className="data-card-head"><div><h3>Every weekend</h3><span>Tap a weekend for its full top 10</span></div></div>
      <ol className="weekend-list">
        {weekends.map((weekend) => (
          <li key={weekend.week} className={weekend.week === current ? 'is-current' : ''}>
            <Link href={`/box-office/${weekend.week}`}>
              <span className="font-mono">{weekend.dates}</span>
              <strong>{weekend.number1}</strong>
              <b>{weekend.topTen}</b>
              <small className={weekend.change.startsWith('-') ? 'is-down' : 'is-up'}>{weekend.change}</small>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  )
}
