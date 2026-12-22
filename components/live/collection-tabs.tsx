'use client'

import { useState } from 'react'
import type { Artwork } from '@/lib/live/art'

type Collection = { key: string; label: string; works: Artwork[] }

export function CollectionTabs({ collections }: { collections: Collection[] }) {
  const [active, setActive] = useState(collections[0]?.key)
  const current = collections.find((collection) => collection.key === active) ?? collections[0]
  if (!current) return null
  return (
    <div className="collection">
      <div className="group-switch collection-switch" role="tablist" aria-label="Collections">
        {collections.map((collection) => (
          <button key={collection.key} type="button" role="tab" aria-selected={collection.key === current.key} className={collection.key === current.key ? 'is-active' : ''} onClick={() => setActive(collection.key)}>{collection.label}</button>
        ))}
      </div>
      <div className="collection-grid" role="tabpanel">
        {current.works.map((work) => (
          <a key={work.id} href={work.link} target="_blank" rel="noopener noreferrer" className="collection-card">
            <span className="collection-image"><img src={work.image} alt={`${work.title} by ${work.artist}`} loading="lazy" /></span>
            <strong>{work.title}</strong>
            <span>{work.artist}{work.date ? ` · ${work.date}` : ''}</span>
          </a>
        ))}
      </div>
    </div>
  )
}
