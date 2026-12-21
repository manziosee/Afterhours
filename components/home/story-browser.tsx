'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Bookmark, Search } from 'lucide-react'
import { CATEGORIES, categoryMeta } from '@/lib/site'
import type { StorySummary } from './types'

const filters = ['Everything', ...CATEGORIES, 'Saved'] as const
type Filter = (typeof filters)[number]
const SAVED_KEY = 'afterhours:saved'
const PAGE_SIZE = 9

export function StoryBrowser({ stories, title = 'Fresh', emphasis = 'frequencies', showFilters = true }: { stories: StorySummary[]; title?: string; emphasis?: string; showFilters?: boolean }) {
  const [active, setActive] = useState<Filter>('Everything')
  const [query, setQuery] = useState('')
  const [saved, setSaved] = useState<string[]>([])
  const [limit, setLimit] = useState(PAGE_SIZE)

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]')
      if (Array.isArray(stored)) setSaved(stored.filter((item): item is string => typeof item === 'string'))
    } catch { /* storage unavailable */ }
    const params = new URLSearchParams(window.location.search)
    const q = params.get('q')
    if (q) setQuery(q.slice(0, 80))
  }, [])

  const visibleStories = useMemo(() => stories.filter((story) => {
    const matchesFilter = active === 'Everything' || (active === 'Saved' ? saved.includes(story.slug) : story.category === active)
    const matchesQuery = `${story.title} ${story.detail} ${story.category}`.toLowerCase().includes(query.trim().toLowerCase())
    return matchesFilter && matchesQuery
  }), [active, query, saved, stories])

  function toggleSaved(slug: string) {
    setSaved((current) => {
      const next = current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug]
      try { localStorage.setItem(SAVED_KEY, JSON.stringify(next)) } catch { /* storage unavailable */ }
      return next
    })
  }

  function countFor(filter: Filter) {
    if (filter === 'Everything') return stories.length
    if (filter === 'Saved') return saved.length
    return stories.filter((story) => story.category === filter).length
  }

  const shown = visibleStories.slice(0, limit)

  return (
    <section className="dispatches section-wrap" id="dispatches" aria-labelledby="dispatches-title">
      <div className="section-heading">
        <div><span className="section-kicker">A LITTLE OF EVERYTHING</span><h2 id="dispatches-title">{title} <em>{emphasis}</em></h2></div>
        <p>Consider this your open tab.<br />Stay as long as you like.</p>
      </div>
      <div className="filter-row" role="group" aria-label="Filter stories">
        {showFilters && filters.filter((filter) => countFor(filter) > 0 || filter === 'Saved').map((filter) => (
          <button key={filter} type="button" className={`filter-button ${active === filter ? 'is-active' : ''}`} aria-pressed={active === filter} onClick={() => { setActive(filter); setLimit(PAGE_SIZE) }}>
            {filter === 'Saved' && <Bookmark size={12} />}{filter}<span>{countFor(filter).toString().padStart(2, '0')}</span>
          </button>
        ))}
        <label className="story-search"><Search size={15} /><span className="sr-only">Search stories</span><input value={query} onChange={(event) => { setQuery(event.target.value); setLimit(PAGE_SIZE) }} placeholder="Search movies, music, sport…" /></label>
        <span className="results-label">{visibleStories.length} STORIES</span>
      </div>
      {shown.length ? (
        <div className="story-grid">
          {shown.map((story, index) => (
            <article className="story-card" key={story.slug} style={{ animationDelay: `${(index % PAGE_SIZE) * 70}ms`, '--accent': categoryMeta[story.category].accent } as React.CSSProperties}>
              <a href={`/stories/${story.slug}`} className="story-image" aria-label={`Read ${story.title}`}>
                <img src={story.image} alt="" loading="lazy" />
                <span className="story-category"><i />{story.category}</span><span className="story-arrow"><ArrowUpRight size={20} /></span>
              </a>
              <div className="story-meta"><span>{story.format}</span><button type="button" onClick={() => toggleSaved(story.slug)} aria-label={saved.includes(story.slug) ? `Remove ${story.title} from saved stories` : `Save ${story.title}`} aria-pressed={saved.includes(story.slug)} className={`save-button ${saved.includes(story.slug) ? 'saved' : ''}`}><Bookmark size={16} fill={saved.includes(story.slug) ? 'currentColor' : 'none'} /></button></div>
              <a href={`/stories/${story.slug}`} className="story-title-link"><h3>{story.title}</h3><p>{story.detail}</p></a>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <p>{active === 'Saved' && !query ? 'Tap the bookmark on any story to save it for later.' : 'No stories found in this frequency.'}</p>
          <button type="button" onClick={() => { setQuery(''); setActive('Everything') }}>Show everything <ArrowRight size={16} /></button>
        </div>
      )}
      {visibleStories.length > shown.length && <button type="button" className="more-link" onClick={() => setLimit((value) => value + PAGE_SIZE)}>SHOW MORE STORIES <ArrowDown size={14} /></button>}
    </section>
  )
}
