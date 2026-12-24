'use client'

import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

/** Registers the service worker and shows "Install app" when the browser offers it. */
export function InstallButton() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null)
  const [ios, setIos] = useState(false)
  const [showTip, setShowTip] = useState(false)

  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/sw.js').catch(() => {})
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone
    if (standalone) return
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent))
    // Keep the event for our own button without blocking the browser's banner (blocking it logs a console warning).
    const capture = (event: Event) => setPrompt(event as InstallPrompt)
    window.addEventListener('beforeinstallprompt', capture)
    window.addEventListener('appinstalled', () => setPrompt(null))
    return () => window.removeEventListener('beforeinstallprompt', capture)
  }, [])

  if (prompt) {
    return <button type="button" className="install-button" onClick={async () => { await prompt.prompt(); setPrompt(null) }}><Download size={13} />Install app</button>
  }
  if (ios) {
    return (
      <span className="install-wrap">
        <button type="button" className="install-button" onClick={() => setShowTip((value) => !value)}><Download size={13} />Add to Home Screen</button>
        {showTip && <span className="install-tip">Tap <b>Share</b> ⬆︎ then <b>Add to Home Screen</b>.</span>}
      </span>
    )
  }
  return null
}
