'use client'

import { useEffect, useState } from 'react'

/** Founded 2022 — so 2026 is Vol. 04, 2027 is Vol. 05, and so on. */
const FOUNDED = 2022

/**
 * Always shows the current year. The server renders the build-time year and the browser
 * corrects it on load, so cached pages never show a stale © year.
 */
export function CurrentYear({ format = 'year' }: { format?: 'year' | 'volume' }) {
  const [year, setYear] = useState(() => new Date().getFullYear())
  useEffect(() => setYear(new Date().getFullYear()), [])
  const text = format === 'volume' ? `VOL. ${String(year - FOUNDED).padStart(2, '0')} — ${year}` : String(year)
  return <span suppressHydrationWarning>{text}</span>
}
