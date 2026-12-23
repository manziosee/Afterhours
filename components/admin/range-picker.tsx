'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { CalendarDays } from 'lucide-react'
import { RANGES } from '@/lib/admin/range'

export function RangePicker({ value, span }: { value: string; span: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  return (
    <div className="ad-filters">
      <label className="ad-select">
        <span className="sr-only">Period</span>
        <select value={value} onChange={(event) => {
          const next = new URLSearchParams(params)
          next.set('range', event.target.value)
          router.push(`${pathname}?${next}`)
        }}>
          {Object.entries(RANGES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <span className="ad-chip"><CalendarDays size={14} /> {span}</span>
      <span className="ad-muted">compared to</span>
      <span className="ad-chip">Previous period</span>
    </div>
  )
}
