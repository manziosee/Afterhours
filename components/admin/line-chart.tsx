'use client'

import { useId, useRef, useState } from 'react'

type Props = {
  current: number[]
  previous?: number[]
  labels: string[]
  height?: number
  format?: 'number' | 'bytes' | 'seconds'
  currentName?: string
  previousName?: string
  axis?: boolean
}

function fmt(value: number, kind: Props['format']) {
  if (kind === 'bytes') {
    if (value < 1024) return `${Math.round(value)} B`
    if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KB`
    if (value < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} MB`
    return `${(value / 1024 ** 3).toFixed(2)} GB`
  }
  if (kind === 'seconds') return `${Math.round(value)}s`
  return new Intl.NumberFormat('en', { maximumFractionDigits: 1, notation: value >= 10_000 ? 'compact' : 'standard' }).format(value)
}

function niceMax(value: number) {
  if (value <= 4) return 4
  const power = 10 ** Math.floor(Math.log10(value))
  const step = [1, 2, 2.5, 5, 10].find((multiple) => multiple * power >= value / 4)! * power
  return step * 4
}

/** Current period (solid) against the previous one (dashed), with a crosshair tooltip. */
export function LineChart({ current, previous, labels, height = 200, format = 'number', currentName = 'This period', previousName = 'Previous period', axis = true }: Props) {
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<number | null>(null)
  const count = Math.max(labels.length, 2)
  const max = niceMax(Math.max(1, ...current, ...(previous ?? [])))
  const width = 600
  const x = (index: number) => (index / (count - 1)) * width
  const y = (value: number) => height - (value / max) * (height - 8) - 2
  const path = (values: number[]) => values.map((value, index) => `${index ? 'L' : 'M'}${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(' ')
  const ticks = [0, 0.5, 1].map((fraction) => max * fraction)

  function onMove(event: React.PointerEvent) {
    const rect = box.current?.getBoundingClientRect()
    if (!rect) return
    const index = Math.round(((event.clientX - rect.left) / rect.width) * (count - 1))
    setHover(Math.min(count - 1, Math.max(0, index)))
  }

  const hoverLeft = hover === null ? 0 : (hover / (count - 1)) * 100
  return (
    <figure className="lc" aria-labelledby={`${id}-caption`}>
      <figcaption id={`${id}-caption`} className="sr-only">{currentName}: {current.map((value, index) => `${labels[index]} ${fmt(value, format)}`).join(', ')}</figcaption>
      <div className="lc-plot">
        <div className="lc-area" ref={box} onPointerMove={onMove} onPointerLeave={() => setHover(null)} style={{ height }}>
          <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" width="100%" height={height} aria-hidden="true">
            {ticks.map((tick) => <line key={tick} x1="0" x2={width} y1={y(tick)} y2={y(tick)} className="lc-grid" vectorEffect="non-scaling-stroke" />)}
            {labels.map((_, index) => <line key={index} x1={x(index)} x2={x(index)} y1="0" y2={height} className="lc-vgrid" vectorEffect="non-scaling-stroke" />)}
            {previous && <path d={path(previous.slice(0, count))} className="lc-prev" vectorEffect="non-scaling-stroke" />}
            <path d={path(current)} className="lc-line" vectorEffect="non-scaling-stroke" />
            {hover !== null && <line x1={x(hover)} x2={x(hover)} y1="0" y2={height} className="lc-cross" vectorEffect="non-scaling-stroke" />}
          </svg>
          {hover !== null && hover < current.length && <span className="lc-dot" style={{ left: `${hoverLeft}%`, top: y(current[hover]) }} />}
          {hover !== null && (
            <div className={`lc-tip ${hoverLeft > 60 ? 'is-left' : ''}`} style={{ left: `${hoverLeft}%` }} role="status">
              <strong>{labels[hover]}</strong>
              <span><i className="lc-key" />{currentName}: <b>{hover < current.length ? fmt(current[hover], format) : '—'}</b></span>
              {previous && <span><i className="lc-key is-prev" />{previousName}: <b>{fmt(previous[hover] ?? 0, format)}</b></span>}
            </div>
          )}
        </div>
        {axis && <div className="lc-y" style={{ height }}>{[...ticks].reverse().map((tick) => <span key={tick}>{fmt(tick, format)}</span>)}</div>}
      </div>
      {axis && <div className="lc-x"><span>{labels[0]}</span><span>{labels[labels.length - 1]}</span></div>}
    </figure>
  )
}
