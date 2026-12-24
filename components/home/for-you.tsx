'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { categoryHref, categoryMeta, type Category } from '@/lib/site'
import type { StorySummary } from './types'

type Me = { name: string; favorites: string[] } | null

/** "For you": stories from the sections a member picked when they joined. Hidden for visitors and members with no picks. */
export function ForYou({ stories }: { stories: StorySummary[] }) {
  const [me, setMe] = useState<Me>(null)
  useEffect(() => {
    fetch('/api/me', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then(setMe).catch(() => {})
  }, [])
  const favorites = (me?.favorites ?? []).filter((name): name is Category => name in categoryMeta)
  if (!me || !favorites.length) return null

  // Newest story from each favourite in turn, so every pick gets a look-in, then the rest by date.
  const pools = favorites.map((category) => stories.filter((story) => story.category === category))
  const picked: StorySummary[] = []
  for (let round = 0; picked.length < 4 && pools.some((pool) => pool[round]); round++) {
    for (const pool of pools) if (pool[round] && picked.length < 4) picked.push(pool[round])
  }
  if (!picked.length) return null

  return (
    <section className="for-you section-wrap" aria-labelledby="for-you-title">
      <div className="section-heading"><div><span className="section-kicker">PICKED FOR {me.name.split(' ')[0].toUpperCase()}</span><h2 id="for-you-title">For <em>you</em></h2></div><p>From the scenes you love:<br />{favorites.join(', ')}.</p></div>
      <div className="for-you-grid">
        {picked.map((story) => (
          <Link key={story.slug} href={`/stories/${story.slug}`} className="for-you-card" style={{ '--accent': categoryMeta[story.category].accent } as React.CSSProperties}>
            <img src={story.image} alt="" loading="lazy" />
            <span><i />{story.category} · {story.format}</span>
            <h3>{story.title}</h3>
          </Link>
        ))}
      </div>
      <div className="for-you-tags">
        {favorites.map((category) => <Link prefetch={false} key={category} href={categoryHref(category)}>More {category} →</Link>)}
        <Link href="/account">Change your picks</Link>
      </div>
    </section>
  )
}
