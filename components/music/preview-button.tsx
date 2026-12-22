'use client'

import { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'

/** One shared <audio> for the whole page, so starting a preview stops the previous one. */
let player: HTMLAudioElement | null = null
const EVENT = 'afterhours:preview'

function current() {
  return player && !player.paused ? player.src : ''
}

export function PreviewButton({ src, label }: { src?: string; label: string }) {
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const sync = () => setPlaying(current() === src)
    window.addEventListener(EVENT, sync)
    return () => window.removeEventListener(EVENT, sync)
  }, [src])

  if (!src) return <span className="preview-button is-empty" aria-hidden="true" />

  function toggle() {
    if (!player) {
      player = new Audio()
      player.volume = 0.8
      player.addEventListener('ended', () => window.dispatchEvent(new Event(EVENT)))
      player.addEventListener('pause', () => window.dispatchEvent(new Event(EVENT)))
      player.addEventListener('play', () => window.dispatchEvent(new Event(EVENT)))
    }
    if (current() === src) {
      player.pause()
    } else {
      player.src = src!
      player.play().catch(() => {})
    }
  }

  return (
    <button type="button" className={`preview-button ${playing ? 'is-playing' : ''}`} onClick={toggle} aria-label={`${playing ? 'Pause' : 'Play'} preview of ${label}`} title="30-second preview">
      {playing ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
      {playing && <span className="eq" aria-hidden="true"><i /><i /><i /></span>}
    </button>
  )
}
