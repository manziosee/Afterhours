import Link from 'next/link'
import { ArrowDown, ArrowUp, Info } from 'lucide-react'
import { change, num, pct } from '@/lib/admin/format'
import { LineChart } from './line-chart'

export function Delta({ current, previous, invert = false, format = (value: number) => num(value) }: { current: number; previous: number; invert?: boolean; format?: (value: number) => string }) {
  const diff = current - previous
  const percent = change(current, previous)
  if (!diff) return <span className="ad-delta is-flat">no change</span>
  const good = invert ? diff < 0 : diff > 0
  return (
    <span className={`ad-delta ${good ? 'is-up' : 'is-down'}`} title={`Previous period: ${format(previous)}`}>
      {diff > 0 ? '+' : '−'}{format(Math.abs(diff))}{percent !== null ? ` (${Math.abs(percent).toFixed(1)}%)` : ''}
      {diff > 0 ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
    </span>
  )
}

export function Card({ title, hint, action, children, className = '' }: { title?: string; hint?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`ad-card ${className}`}>
      {(title || action) && (
        <header className="ad-card-head">
          {title && <h3>{title}{hint && <span className="ad-hint" title={hint}><Info size={13} /></span>}</h3>}
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

export function StatCard({ title, hint, value, previous, display, series, labels, format, href, invert }: {
  title: string
  hint?: string
  value: number
  previous: number
  display?: string
  series?: { current: number[]; previous: number[] }
  labels?: string[]
  format?: 'number' | 'bytes' | 'seconds'
  href?: string
  invert?: boolean
}) {
  const body = (
    <>
      <div className="ad-stat-value"><strong>{display ?? num(value)}</strong><Delta current={value} previous={previous} invert={invert} /></div>
      {series && labels && <LineChart current={series.current} previous={series.previous} labels={labels} height={120} format={format} currentName={title} />}
    </>
  )
  return (
    <Card title={title} hint={hint} action={href ? <Link className="ad-link" href={href}>View</Link> : undefined} className="ad-stat">
      {body}
    </Card>
  )
}

/** Categorical slots from the validated reference palette, in fixed order. */
export const SERIES = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)', 'var(--s7)', 'var(--s8)']
export const SECTION_ORDER = ['Movies', 'Music', 'Sport', 'Entertainment', 'Art', 'Culture', 'Money']
export const sectionColor = (section: string) => {
  const index = SECTION_ORDER.indexOf(section)
  return index >= 0 ? SERIES[index] : 'var(--s-other)'
}

/** A stacked bar with one row per part, like a payments breakdown. Small parts fold into "Other". */
export function Breakdown({ rows, colorFor, format = num, empty = 'Nothing yet for this period.' }: { rows: Array<{ label: string; value: number }>; colorFor?: (label: string, index: number) => string; format?: (value: number) => string; empty?: string }) {
  const total = rows.reduce((sum, row) => sum + row.value, 0)
  if (!total) return <Empty>{empty}</Empty>
  const color = (label: string, index: number) => colorFor?.(label, index) ?? (index < 7 ? SERIES[index] : 'var(--s-other)')
  return (
    <div className="ad-breakdown">
      <div className="ad-stack" role="img" aria-label={rows.map((row) => `${row.label} ${pct(row.value, total).toFixed(1)}%`).join(', ')}>
        {rows.filter((row) => row.value > 0).map((row, index) => (
          <span key={row.label} style={{ flexGrow: row.value, background: color(row.label, rows.indexOf(row)) }} title={`${row.label}: ${format(row.value)} (${pct(row.value, total).toFixed(1)}%)`} data-index={index} />
        ))}
      </div>
      <ul>
        {rows.map((row, index) => (
          <li key={row.label}>
            <i style={{ background: color(row.label, index) }} />
            <span>{row.label}</span>
            <b>{format(row.value)}</b>
            <small>({pct(row.value, total).toFixed(1)}%)</small>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function BarList({ rows, format = num, empty = 'Nothing yet for this period.', unit }: { rows: Array<{ label: React.ReactNode; value: number; sub?: React.ReactNode; key?: string }>; format?: (value: number) => string; empty?: string; unit?: string }) {
  const max = Math.max(...rows.map((row) => row.value), 0)
  if (!max) return <Empty>{empty}</Empty>
  return (
    <ul className="ad-bars">
      {rows.map((row, index) => (
        <li key={row.key ?? (typeof row.label === 'string' ? row.label : index)} title={`${format(row.value)}${unit ? ` ${unit}` : ''}`}>
          <span className="ad-bar" style={{ width: `${Math.max(2, (row.value / max) * 100)}%` }} />
          <span className="ad-bar-label">{row.label}{row.sub && <small>{row.sub}</small>}</span>
          <b>{format(row.value)}</b>
        </li>
      ))}
    </ul>
  )
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="ad-empty">{children}</p>
}

export function PageTitle({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="ad-title">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children && <div className="ad-title-actions">{children}</div>}
    </div>
  )
}
