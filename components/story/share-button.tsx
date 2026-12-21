'use client'

import { useState } from 'react'
import { Check, Link2, Send } from 'lucide-react'

type ShareBarProps = { url: string; title: string }

export function ShareBar({ url, title }: ShareBarProps) {
  const [copied, setCopied] = useState(false)
  const text = encodeURIComponent(title)
  const link = encodeURIComponent(url)
  const targets = [
    { label: 'WhatsApp', href: `https://wa.me/?text=${text}%20${link}` },
    { label: 'X', href: `https://x.com/intent/post?text=${text}&url=${link}` },
    { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${link}` },
    { label: 'Telegram', href: `https://t.me/share/url?url=${link}&text=${text}` },
  ]

  async function nativeShareOrCopy() {
    try {
      if (navigator.share) {
        await navigator.share({ title, url })
        return
      }
      await navigator.clipboard.writeText(url)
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
        <a key={target.label} className="share-chip" href={target.href} target="_blank" rel="noopener noreferrer">{target.label}</a>
      ))}
      <button className="share-chip" type="button" onClick={nativeShareOrCopy}>
        {copied ? <><Check size={13} /> Copied</> : <><Link2 size={13} /> Copy link</>}
      </button>
      <span className="share-hint"><Send size={12} /> Know someone who&apos;d love this?</span>
    </div>
  )
}
