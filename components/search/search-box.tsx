'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Search } from 'lucide-react'
import type { SearchHit } from '@/lib/search'

const ORDER: SearchHit['type'][] = ['Team', 'League', 'Movie', 'Artist', 'Story', 'Page']
const LABEL: Record<SearchHit['type'], string> = { Team: 'Teams', League: 'Leagues', Movie: 'Films', Artist: 'Artists', Story: 'Stories', Page: 'Pages' }
const SUGGESTIONS = ['Arsenal', 'Lakers', 'Avengers', 'Taylor Swift', 'Rwanda', 'Box office', 'Real Madrid', 'Burna Boy']

export function SearchBox({ initial = '' }: { initial?: string }) {
  const [query, setQuery] = useState(initial)
  const [results, setResults] = useState<SearchHit[]>([])
  const [loading, setLoading] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => { input.current?.focus() }, [])

  useEffect(() => {
    const term = query.trim()
    const url = new URL(window.location.href)
    if (term) url.searchParams.set('q', term); else url.searchParams.delete('q')
    window.history.replaceState(null, '', url)
    if (term.length < 2) { setResults([]); return }
    setLoading(true)
    const controller = new AbortController()
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: controller.signal })
        .then((response) => response.json())
        .then((data) => setResults(data.results ?? []))
        .catch(() => {})
        .finally(() => setLoading(false))
    }, 220)
    return () => { clearTimeout(timer); controller.abort() }
  }, [query])

  const groups = ORDER.map((type) => ({ type, hits: results.filter((hit) => hit.type === type) })).filter((group) => group.hits.length)

  return (
    <div className="search-box">
      <label className="search-field">
        <Search size={22} />
        <input ref={input} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search teams, films, artists, stories…" aria-label="Search Afterhours" type="search" autoComplete="off" />
        {loading && <span className="search-spinner" aria-hidden="true" />}
      </label>
      {query.trim().length < 2 ? (
        <div className="search-suggestions"><span>Try</span>{SUGGESTIONS.map((suggestion) => <button key={suggestion} type="button" onClick={() => setQuery(suggestion)}>{suggestion}</button>)}</div>
      ) : !loading && results.length === 0 ? (
        <p className="live-empty">Nothing found for “{query}”. Try a team, a film or an artist.</p>
      ) : (
        <div className="search-results">
          {groups.map((group) => (
            <div key={group.type} className="search-group">
              <h2>{LABEL[group.type]}</h2>
              <ul>
                {group.hits.map((hit) => (
                  <li key={hit.href}>
                    <Link href={hit.href}>
                      {hit.image ? <img src={hit.image} alt="" width={40} height={40} loading="lazy" className={group.type === 'Team' ? 'is-logo' : ''} /> : <span className="search-initial">{hit.title.slice(0, 1)}</span>}
                      <span><strong>{hit.title}</strong>{hit.subtitle && <small>{hit.subtitle}</small>}</span>
                      <ArrowUpRight size={14} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
