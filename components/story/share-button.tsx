'use client'

import { useState } from 'react'
import { Check, Link2 } from 'lucide-react'
import { track } from '@/lib/analytics/client'
import { siFacebook, siTelegram, siWhatsapp, siX, type SimpleIcon } from 'simple-icons'

type ShareBarProps = { url: string; title: string }

function BrandIcon({ icon, size = 16 }: { icon: SimpleIcon; size?: number }) {
  return (
    <svg role="img" viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d={icon.path} />
    </svg>
  )
}

export function ShareBar({ url, title }: ShareBarProps) {
  const [copied, setCopied] = useState(false)
  const text = encodeURIComponent(title)
  // Tag shared links so visits they bring show up as "Shared link" on the dashboard.
  const tagged = (medium: string) => {
    const shared = new URL(url)
    shared.searchParams.set('utm_source', 'share')
    shared.searchParams.set('utm_medium', medium)
    return shared.toString()
  }
  const link = (medium: string) => encodeURIComponent(tagged(medium))
  const targets = [
    { label: 'WhatsApp', icon: siWhatsapp, color: `#${siWhatsapp.hex}`, href: `https://wa.me/?text=${text}%20${link('whatsapp')}` },
    { label: 'X', icon: siX, color: '#000000', href: `https://x.com/intent/post?text=${text}&url=${link('x')}` },
    { label: 'Facebook', icon: siFacebook, color: `#${siFacebook.hex}`, href: `https://www.facebook.com/sharer/sharer.php?u=${link('facebook')}` },
    { label: 'Telegram', icon: siTelegram, color: `#${siTelegram.hex}`, href: `https://t.me/share/url?url=${link('telegram')}&text=${text}` },
  ]

  async function nativeShareOrCopy() {
    try {
      if (navigator.share) {
        await navigator.share({ title, url: tagged('native') })
        track('share', { target: 'Share sheet', label: title })
        return
      }
      await navigator.clipboard.writeText(tagged('copy'))
      track('share', { target: 'Copy link', label: title })
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      /* user cancelled the share sheet */
    }
  }

  return (
    <div className="share-bar" aria-label="Share this story">
      <span className="share-label">SHARE</span>
      {targets.map((target) => (
        <a
          key={target.label}
          className="share-chip share-brand"
          href={target.href}
          target="_blank"
          rel="noopener noreferrer"
          data-share={target.label}
          aria-label={`Share on ${target.label}`}
          title={`Share on ${target.label}`}
          style={{ '--brand': target.color } as React.CSSProperties}
        >
          <BrandIcon icon={target.icon} />
          <span>{target.label}</span>
        </a>
      ))}
      <button className="share-chip" type="button" onClick={nativeShareOrCopy}>
        {copied ? <><Check size={14} /> Copied</> : <><Link2 size={14} /> Copy link</>}
      </button>
    </div>
  )
}
