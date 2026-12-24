'use client'

import { useEffect, useMemo, useState } from 'react'
import { Card, Empty, BarList } from './ui'
import { MAP, MAP_HEIGHT, project } from '@/lib/admin/map'
import { countryName, flag, timeAgo } from '@/lib/admin/format'

type Reader = { id: string; member: boolean; path: string; title: string | null; section: string; country: string | null; city: string | null; latitude: number | null; longitude: number | null; device: string | null; channel: string; referrerHost: string | null; createdAt: string }
type Data = { now: string; readers: Reader[]; minutes: { t: string; n: number }[] }
type Spot = { key: string; x: number; y: number; place: string; readers: Reader[] }

const REFRESH = 15_000
const time = new Intl.DateTimeFormat('en', { hour: '2-digit', minute: '2-digit' })

export function LiveView({ land }: { land: string }) {
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState(false)
  const [hover, setHover] = useState<Spot | null>(null)
  const [bar, setBar] = useState<number | null>(null)

  useEffect(() => {
    let alive = true
    const load = () => fetch('/api/admin/live', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((next: Data) => { if (alive) { setData(next); setFailed(false) } })
      .catch(() => alive && setFailed(true))
    load()
    const timer = setInterval(() => { if (document.visibilityState === 'visible') load() }, REFRESH)
    return () => { alive = false; clearInterval(timer) }
  }, [])

  // Readers in the same city share one dot; its size grows with the count.
  const spots = useMemo(() => {
    const map = new Map<string, Spot>()
    for (const reader of data?.readers ?? []) {
      if (reader.latitude == null || reader.longitude == null) continue
      const key = `${reader.latitude.toFixed(1)},${reader.longitude.toFixed(1)}`
      const [x, y] = project(reader.longitude, Math.max(reader.latitude, MAP.south))
      const spot = map.get(key) ?? { key, x, y, place: [reader.city, countryName(reader.country)].filter(Boolean).join(', '), readers: [] }
      spot.readers.push(reader)
      map.set(key, spot)
    }
    return [...map.values()].sort((a, b) => b.readers.length - a.readers.length)
  }, [data])

  if (!data) return <Card><Empty>{failed ? 'Couldn’t load live readers. Retrying…' : 'Loading live readers…'}</Empty></Card>

  const readers = data.readers
  const unplaced = readers.filter((r) => r.latitude == null).length
  const count = (pick: (r: Reader) => string) => Object.entries(readers.reduce<Record<string, number>>((acc, r) => { const k = pick(r); acc[k] = (acc[k] ?? 0) + 1; return acc }, {})).sort((a, b) => b[1] - a[1])
  const pages = count((r) => r.path).slice(0, 8)
  const titles = new Map(readers.map((r) => [r.path, r.title]))
  const countries = count((r) => r.country ?? '').slice(0, 6)
  const max = Math.max(1, ...data.minutes.map((m) => m.n))
  const barWidth = 100 / data.minutes.length

  return (
    <>
      <div className="ad-grid">
        <Card title="Reading right now" hint="Visitors who opened a page in the last 5 minutes">
          <p className="ad-big"><span className="ad-live-dot" aria-hidden="true" />{readers.length}</p>
          <p className="ad-muted">{readers.filter((r) => r.member).length} signed-in member{readers.filter((r) => r.member).length === 1 ? '' : 's'} · updated {time.format(new Date(data.now))}</p>
        </Card>
        <Card title="Readers per minute" hint="Last 30 minutes">
          <div className="ad-minutes" onMouseLeave={() => setBar(null)}>
            <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={`Readers per minute, last 30 minutes. Peak ${max}.`}>
              {data.minutes.map((m, i) => {
                const h = (m.n / max) * 36
                return (
                  <g key={m.t} onMouseEnter={() => setBar(i)}>
                    <rect x={i * barWidth} y={0} width={barWidth} height={40} fill="transparent" />
                    {m.n > 0 && <rect x={i * barWidth + 0.35} y={40 - h} width={barWidth - 0.7} height={h} rx={0.8} fill="var(--s1)" opacity={bar === null || bar === i ? 1 : 0.45} />}
                  </g>
                )
              })}
            </svg>
            <div className="ad-minutes-axis"><span>30 min ago</span><span>now</span></div>
            {bar !== null && <div className="ad-minutes-tip" style={{ left: `${Math.min(88, Math.max(4, (bar + 0.5) * barWidth))}%` }}><b>{data.minutes[bar].n}</b> reader{data.minutes[bar].n === 1 ? '' : 's'} · {time.format(new Date(data.minutes[bar].t))}</div>}
          </div>
        </Card>
        <Card title="Countries now">
          {countries.length ? <BarList rows={countries.map(([code, n]) => ({ key: code, label: <>{flag(code)} {countryName(code)}</>, value: n }))} /> : <Empty>Nobody yet.</Empty>}
        </Card>
      </div>

      <Card title="Where they are" hint="Approximate city, from the reader’s network">
        <div className="ad-map">
          <svg viewBox={`0 0 ${MAP.width} ${MAP_HEIGHT.toFixed(0)}`} role="img" aria-label={`World map with ${spots.length} reader location${spots.length === 1 ? '' : 's'}`}>
            <path d={land} className="ad-map-land" />
            {spots.map((spot) => {
              const r = Math.min(18, 5 + Math.sqrt(spot.readers.length) * 3)
              return (
                <g key={spot.key} className="ad-map-spot" onMouseEnter={() => setHover(spot)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(spot)} onBlur={() => setHover(null)} tabIndex={0} aria-label={`${spot.place}: ${spot.readers.length} reading`}>
                  <circle cx={spot.x} cy={spot.y} r={r + 8} fill="transparent" />
                  <circle cx={spot.x} cy={spot.y} r={r} className="ad-map-pulse" />
                  <circle cx={spot.x} cy={spot.y} r={r} className="ad-map-dot" />
                  {spot.readers.length > 1 && <text x={spot.x} y={spot.y + 3.5} textAnchor="middle">{spot.readers.length}</text>}
                </g>
              )
            })}
          </svg>
          {hover && (
            <div className="ad-map-tip" style={{ left: `${(hover.x / MAP.width) * 100}%`, top: `${(hover.y / MAP_HEIGHT) * 100}%` }}>
              <b>{hover.place || 'Unknown place'}</b>
              <small>{hover.readers.length} reading now</small>
              <ul>{hover.readers.slice(0, 5).map((r) => <li key={r.id}>{r.title || r.path}</li>)}</ul>
            </div>
          )}
          {!readers.length && <p className="ad-map-empty">Nobody is on the site right now. Dots appear here as people read.</p>}
        </div>
        {unplaced > 0 && <p className="ad-muted">{unplaced} reader{unplaced === 1 ? '' : 's'} without a location (for example on your own computer while testing).</p>}
      </Card>

      <div className="ad-grid ad-grid-2">
        <Card title="Pages being read">
          {pages.length ? <BarList rows={pages.map(([path, n]) => ({ key: path, label: <a className="ad-link" href={path} target="_blank" rel="noreferrer">{titles.get(path) || path}</a>, sub: path, value: n }))} /> : <Empty>Nothing right now.</Empty>}
        </Card>
        <Card title="Every reader">
          {readers.length ? (
            <table className="ad-table">
              <thead><tr><th>Where</th><th>Reading</th><th>From</th><th>When</th></tr></thead>
              <tbody>
                {readers.map((r) => (
                  <tr key={r.id}>
                    <td>{flag(r.country)} {r.city ? `${r.city}, ` : ''}{countryName(r.country)}<small> · {r.device}{r.member ? ' · member' : ''}</small></td>
                    <td><a className="ad-link" href={r.path} target="_blank" rel="noreferrer">{r.title || r.path}</a></td>
                    <td>{r.channel === 'Direct' ? 'Direct' : r.referrerHost ?? r.channel}</td>
                    <td>{timeAgo(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <Empty>Nobody right now.</Empty>}
        </Card>
      </div>
    </>
  )
}
