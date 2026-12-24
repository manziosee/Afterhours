'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Newspaper, Search } from 'lucide-react'
import type { SearchHit, SearchResponse } from '@/lib/search'
import { When } from '@/components/live/when'
import { GameCard } from '@/components/live/scoreboard'
import { track } from '@/lib/analytics/client'

const ORDER: SearchHit['type'][] = ['Team', 'League', 'Movie', 'Artist', 'Story', 'Page']
const LABEL: Record<SearchHit['type'], string> = { Team: 'Teams', League: 'Leagues', Movie: 'Films', Artist: 'Music artists', Story: 'Stories', Page: 'Pages' }
const SUGGESTIONS = ['Drake', 'Kevin Durant', 'Arsenal', 'Bitcoin', 'Avengers', 'Taylor Swift', 'Rwanda', 'Burna Boy', 'Cricket']

const empty: SearchResponse = { query: '', results: [], topics: [], news: [] }

export function SearchBox({ initial = '' }: { initial?: string }) {
  const [query, setQuery] = useState(initial)
  const [data, setData] = useState<SearchResponse>(empty)
  const [loading, setLoading] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => { input.current?.focus() }, [])

  useEffect(() => {
    const term = query.trim()
    const url = new URL(window.location.href)
    if (term) url.searchParams.set('q', term); else url.searchParams.delete('q')
    window.history.replaceState(null, '', url)
    if (term.length < 2) { setData(empty); setLoading(false); return }
    setLoading(true)
    const controller = new AbortController()
    let logTimer: ReturnType<typeof setTimeout> | undefined
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: controller.signal })
        .then((response) => response.json())
        .then((json: SearchResponse) => {
          setData({ ...empty, ...json })
          // Log the search once the person stops typing and has the results in front of them.
          logTimer = setTimeout(() => track('search', { query: term, results: json.results.length + json.topics.length + json.news.length + (json.knowledge ? 1 : 0) }), 1500)
        })
        .catch(() => {})
        .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    }, 260)
    return () => { clearTimeout(timer); clearTimeout(logTimer); controller.abort() }
  }, [query])

  const { results, knowledge, topics, news, games } = data
  const groups = ORDER.map((type) => ({ type, hits: results.filter((hit) => hit.type === type) })).filter((group) => group.hits.length)
  const nothing = !results.length && !knowledge && !topics.length && !news.length

  return (
    <div className="search-box">
      <label className="search-field">
        <Search size={22} />
        <input ref={input} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search anyone or anything — people, teams, films, artists, news…" aria-label="Search" type="search" autoComplete="off" />
        {loading && <span className="search-spinner" aria-hidden="true" />}
      </label>
      {query.trim().length < 2 ? (
        <div className="search-suggestions"><span>Try</span>{SUGGESTIONS.map((suggestion) => <button key={suggestion} type="button" onClick={() => setQuery(suggestion)}>{suggestion}</button>)}</div>
      ) : !loading && nothing ? (
        <p className="live-empty">Nothing found for “{query}”. Try another spelling or a shorter name.</p>
      ) : (
        <div className="search-global">
          {knowledge && (
            <Link href={knowledge.href} className="knowledge-card">
              {knowledge.image && <img src={knowledge.image} alt="" loading="lazy" />}
              <div>
                <span className="section-kicker">TOP RESULT</span>
                <h2>{knowledge.title}</h2>
                {knowledge.description && <p className="knowledge-desc">{knowledge.description}</p>}
                {knowledge.extract && <p>{knowledge.extract}</p>}
                <span className="knowledge-more">Profile & latest news <ArrowUpRight size={14} /></span>
              </div>
            </Link>
          )}

          {games && (
            <div className="search-group search-games">
              <h2>{games.logo && <img src={games.logo} alt="" width={18} height={18} />} {games.team}: {games.live ? 'playing now' : 'latest result & next game'}</h2>
              <div className="game-grid">
                {games.live && <GameCard game={games.live} showLeague />}
                {games.last && <GameCard game={games.last} showLeague />}
                {games.next && <GameCard game={games.next} showLeague />}
              </div>
              <Link className="knowledge-more" href={games.href}>All fixtures & results <ArrowUpRight size={14} /></Link>
            </div>
          )}

          {news.length > 0 && (
            <div className="search-group search-news">
              <h2><Newspaper size={14} /> Latest news on “{data.query}”</h2>
              <ul>
                {news.map((item) => (
                  <li key={item.link}>
                    <a href={item.link} target="_blank" rel="noopener noreferrer">
                      <span><strong>{item.title}</strong><small>{item.source} · <When iso={item.date} /></small></span>
                      <ArrowUpRight size={14} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {topics.length > 0 && (
            <div className="search-group">
              <h2>More people & things called “{data.query}”</h2>
              <div className="topic-grid">
                {topics.map((topic) => (
                  <Link key={topic.title} href={topic.href} className="topic-card">
                    {topic.image ? <img src={topic.image} alt="" loading="lazy" /> : <span className="search-initial">{topic.title.slice(0, 1)}</span>}
                    <span><strong>{topic.title}</strong>{topic.description && <small>{topic.description}</small>}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {groups.length > 0 && (
            <div className="search-results">
              {groups.map((group) => (
                <div key={group.type} className="search-group">
                  <h2>On Afterhours · {LABEL[group.type]}</h2>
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
      )}
    </div>
  )
}
