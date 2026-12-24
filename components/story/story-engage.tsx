'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Bookmark, BookmarkCheck, MessageCircle, Trash2 } from 'lucide-react'
import { visitorId } from '@/lib/analytics/client'

type Comment = { id: string; name: string; body: string; createdAt: string; mine: boolean }
type State = { reactions: Record<string, number>; mine: string[]; comments: Comment[]; saved: boolean; user?: { name: string } | null }
type Story = { slug: string; title: string; image?: string; category: string }

const ago = (iso: string) => {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  if (minutes < 1440) return `${Math.round(minutes / 60)} h ago`
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(iso))
}

/** Reactions, save-for-later and comments under a story. Loads after the page so the story itself stays cached. */
export function StoryEngage({ story }: { story: Story }) {
  const [state, setState] = useState<State | null>(null)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const api = `/api/stories/${encodeURIComponent(story.slug)}/engage`

  useEffect(() => {
    fetch(`${api}?v=${encodeURIComponent(visitorId())}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((data) => data && setState(data)).catch(() => {})
  }, [api])

  const post = useCallback(async (body: object) => {
    setError('')
    const response = await fetch(api, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) { setError(data.error ?? 'Something went wrong.'); return false }
    setState((current) => (current ? { ...current, ...data, mine: data.mine?.length || 'emoji' in body ? data.mine : current.mine } : data))
    return true
  }, [api])

  if (!state) return <section className="engage is-loading" aria-hidden="true" />

  const react = (emoji: string) => {
    // Optimistic: flip it locally, then trust the server's counts.
    const on = state.mine.includes(emoji)
    setState({ ...state, mine: on ? state.mine.filter((e) => e !== emoji) : [...state.mine, emoji], reactions: { ...state.reactions, [emoji]: Math.max(0, (state.reactions[emoji] ?? 0) + (on ? -1 : 1)) } })
    void post({ action: 'react', emoji, visitorId: visitorId() })
  }

  const toggleSave = async () => {
    if (!state.user) { window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`; return }
    const saved = !state.saved
    setState({ ...state, saved })
    const response = saved
      ? await fetch('/api/saved', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: 'story', key: story.slug, label: story.title, href: `/stories/${story.slug}`, ...(story.image ? { image: story.image } : {}), meta: story.category }) })
      : await fetch(`/api/saved?kind=story&key=${encodeURIComponent(story.slug)}`, { method: 'DELETE' })
    if (!response.ok) setState((current) => current && { ...current, saved: !saved })
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    if (await post({ action: 'comment', body: draft })) setDraft('')
    setBusy(false)
  }

  return (
    <section className="engage" aria-label="Reactions and comments">
      <div className="engage-bar">
        <div className="engage-reactions" role="group" aria-label="React to this story">
          {Object.entries(state.reactions).map(([emoji, count]) => (
            <button key={emoji} type="button" className={state.mine.includes(emoji) ? 'is-on' : ''} aria-pressed={state.mine.includes(emoji)} onClick={() => react(emoji)}>
              <span aria-hidden="true">{emoji}</span><b>{count > 0 ? count : ''}</b>
            </button>
          ))}
        </div>
        <button type="button" className={`engage-save ${state.saved ? 'is-on' : ''}`} onClick={toggleSave} aria-pressed={state.saved}>
          {state.saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}{state.saved ? 'Saved' : 'Save for later'}
        </button>
      </div>

      <div className="engage-comments">
        <h2><MessageCircle size={18} /> {state.comments.length ? `${state.comments.length} comment${state.comments.length === 1 ? '' : 's'}` : 'Comments'}</h2>
        {state.user ? (
          <form onSubmit={submit} className="engage-form">
            <textarea value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} rows={3} placeholder={`What did you think, ${state.user.name.split(' ')[0]}?`} aria-label="Your comment" required />
            <div><small>{draft.length}/1000 · Be kind. Comments show your name.</small><button type="submit" className="form-submit" disabled={busy || draft.trim().length < 2}>{busy ? 'Posting…' : 'Post comment'}</button></div>
          </form>
        ) : (
          <p className="engage-signin"><Link href={`/login?next=/stories/${story.slug}`}>Sign in</Link> or <Link href={`/join?next=/stories/${story.slug}`}>join free</Link> to comment and save stories.</p>
        )}
        {error && <p className="engage-error" role="alert">{error}</p>}
        {state.comments.length > 0 ? (
          <ol className="engage-list">
            {state.comments.map((comment) => (
              <li key={comment.id}>
                <span className="engage-avatar" aria-hidden="true">{comment.name.charAt(0).toUpperCase()}</span>
                <div>
                  <p className="engage-who"><b>{comment.name}</b><time dateTime={comment.createdAt}>{ago(comment.createdAt)}</time>
                    {comment.mine && <button type="button" aria-label="Delete your comment" onClick={() => post({ action: 'delete-comment', id: comment.id })}><Trash2 size={13} /></button>}
                  </p>
                  <p className="engage-body">{comment.body}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : <p className="engage-empty">No comments yet — start the conversation.</p>}
      </div>
    </section>
  )
}
