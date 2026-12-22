'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Share2 } from 'lucide-react'
import type { DailyGame } from '@/lib/game'

const MAX = 6
const BLUR = [30, 22, 15, 9, 4, 1.5]
const KEY = 'afterhours:poster-reveal'

type Saved = { day: number; guesses: string[]; done: boolean; won: boolean }
type Stats = { played: number; wins: number; streak: number; best: number; lastDay: number; dist: number[] }

const emptyStats: Stats = { played: 0, wins: 0, streak: 0, best: 0, lastDay: 0, dist: [0, 0, 0, 0, 0, 0] }
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

function untilMidnightUtc() {
  const now = new Date()
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  const minutes = Math.max(0, Math.floor((next - now.getTime()) / 60000))
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
}

export function PosterReveal({ game }: { game: DailyGame }) {
  const [state, setState] = useState<Saved>({ day: game.day, guesses: [], done: false, won: false })
  const [stats, setStats] = useState<Stats>(emptyStats)
  const [input, setInput] = useState('')
  const [copied, setCopied] = useState(false)
  const [countdown, setCountdown] = useState('')

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { today?: Saved; stats?: Stats } | null
      if (saved?.today?.day === game.day) setState(saved.today)
      if (saved?.stats) setStats({ ...emptyStats, ...saved.stats })
    } catch { /* first visit */ }
    setCountdown(untilMidnightUtc())
    const timer = setInterval(() => setCountdown(untilMidnightUtc()), 30_000)
    return () => clearInterval(timer)
  }, [game.day])

  function persist(today: Saved, nextStats: Stats) {
    setState(today)
    setStats(nextStats)
    localStorage.setItem(KEY, JSON.stringify({ today, stats: nextStats }))
  }

  const matches = useMemo(() => {
    const term = input.trim().toLowerCase()
    if (term.length < 2) return []
    return game.titles.filter((title) => title.toLowerCase().includes(term) && !state.guesses.some((guess) => same(guess, title))).slice(0, 6)
  }, [input, game.titles, state.guesses])

  function guess(title: string) {
    if (state.done || !title.trim()) return
    const guesses = [...state.guesses, title.trim()]
    const won = same(title, game.answer.title)
    const done = won || guesses.length >= MAX
    let nextStats = stats
    if (done) {
      const continues = stats.lastDay === game.day - 1
      const streak = won ? (continues ? stats.streak + 1 : 1) : 0
      const dist = [...stats.dist]
      if (won) dist[guesses.length - 1] += 1
      nextStats = { played: stats.played + 1, wins: stats.wins + (won ? 1 : 0), streak, best: Math.max(stats.best, streak), lastDay: game.day, dist }
    }
    persist({ day: game.day, guesses, done, won }, nextStats)
    setInput('')
  }

  async function share() {
    const squares = state.guesses.map((item) => (same(item, game.answer.title) ? '🟩' : '🟥')).join('')
    const text = `Afterhours Poster Reveal #${game.day} 🎬 ${state.won ? state.guesses.length : 'X'}/${MAX}\n${squares}\n${window.location.origin}/play`
    try {
      if (navigator.share) await navigator.share({ text })
      else { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000) }
    } catch { /* cancelled */ }
  }

  const step = state.done ? BLUR.length : state.guesses.length
  const blur = state.done ? 0 : BLUR[Math.min(step, BLUR.length - 1)]
  const hintsShown = state.done ? game.hints.length : Math.min(state.guesses.length, game.hints.length)
  const winRate = stats.played ? Math.round((stats.wins / stats.played) * 100) : 0

  return (
    <div className="reveal">
      <div className="reveal-poster">
        <img src={game.answer.poster} alt={state.done ? `${game.answer.title} poster` : 'Mystery film poster'} style={{ filter: `blur(${blur}px) saturate(${state.done ? 1 : 1.3})` }} draggable={false} />
        <span className="reveal-day font-mono">#{game.day}</span>
        {state.done && <span className={`reveal-result ${state.won ? 'is-won' : 'is-lost'}`}>{state.won ? 'GOT IT' : 'NEXT TIME'}</span>}
      </div>

      <div className="reveal-panel">
        <div className="reveal-tries" aria-label={`${state.guesses.length} of ${MAX} guesses used`}>
          {Array.from({ length: MAX }, (_, index) => {
            const item = state.guesses[index]
            return <span key={index} className={item ? (same(item, game.answer.title) ? 'is-right' : 'is-wrong') : ''} />
          })}
        </div>

        {state.done ? (
          <div className="reveal-done">
            <span className="section-kicker">TODAY&apos;S FILM</span>
            <h2>{game.answer.title}</h2>
            <p>{state.won ? `Solved in ${state.guesses.length} ${state.guesses.length === 1 ? 'guess' : 'guesses'}.` : 'The poster got the better of you today.'} New film in <b>{countdown}</b>.</p>
            <div className="movie-actions">
              <button type="button" className="pill-button" onClick={share}><Share2 size={14} />{copied ? 'Copied!' : 'Share result'}</button>
              {game.answer.href && <Link className="pill-button ghost" href={game.answer.href}>Trailer & where to watch <ArrowUpRight size={14} /></Link>}
            </div>
          </div>
        ) : (
          <form className="reveal-form" onSubmit={(event) => { event.preventDefault(); guess(matches[0] ?? input) }}>
            <label htmlFor="reveal-guess">Guess {state.guesses.length + 1} of {MAX}</label>
            <div className="reveal-input">
              <input id="reveal-guess" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Start typing a film title…" autoComplete="off" />
              <button type="submit" className="pill-button">Guess</button>
            </div>
            {matches.length > 0 && <ul className="reveal-matches">{matches.map((title) => <li key={title}><button type="button" onClick={() => guess(title)}>{title}</button></li>)}</ul>}
            <button type="button" className="reveal-skip" onClick={() => guess('— skipped —')}>Skip (reveal more)</button>
          </form>
        )}

        {state.guesses.length > 0 && (
          <ol className="reveal-guesses">{state.guesses.map((item, index) => <li key={index} className={same(item, game.answer.title) ? 'is-right' : ''}>{item}</li>)}</ol>
        )}

        <dl className="reveal-hints">
          {game.hints.map((hint, index) => (
            <div key={hint.label} className={index < hintsShown ? 'is-open' : ''}>
              <dt>{hint.label}</dt>
              <dd>{index < hintsShown ? hint.value : `Unlocks after guess ${index + 1}`}</dd>
            </div>
          ))}
        </dl>

        <div className="reveal-stats">
          <div><b>{stats.played}</b><span>Played</span></div>
          <div><b>{winRate}%</b><span>Win rate</span></div>
          <div><b>{stats.streak}</b><span>Streak</span></div>
          <div><b>{stats.best}</b><span>Best</span></div>
        </div>
      </div>
    </div>
  )
}
