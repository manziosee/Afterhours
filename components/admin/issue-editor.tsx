'use client'

import { useActionState, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { marked } from 'marked'
import { Eye, Loader2, PenLine, Send, Sparkles } from 'lucide-react'
import { saveIssue, type IssueState } from '@/lib/actions/newsletter'

type Latest = { title: string; description: string; url: string; image?: string }
export type EditableIssue = { id?: string; subject: string; preheader: string; body: string; status: string }

function Buttons({ subscribers, confirmed }: { subscribers: number; confirmed: boolean }) {
  const { pending } = useFormStatus()
  return (
    <div className="se-actions">
      {pending && <Loader2 size={16} className="se-spin" />}
      <button className="ad-button" name="intent" value="save" disabled={pending}>Save draft</button>
      <button className="ad-button" name="intent" value="test" disabled={pending}>Send me a test</button>
      <button className="ad-primary" name="intent" value="send" disabled={pending || !confirmed || !subscribers}><Send size={14} /> Send to {subscribers} subscriber{subscribers === 1 ? '' : 's'}</button>
    </div>
  )
}

export function IssueEditor({ issue, subscribers, latest, emailReady }: { issue: EditableIssue; subscribers: number; latest: Latest[]; emailReady: boolean }) {
  const [state, action] = useActionState<IssueState, FormData>(saveIssue, { id: issue.id })
  const [subject, setSubject] = useState(issue.subject)
  const [body, setBody] = useState(issue.body)
  const [tab, setTab] = useState<'write' | 'preview'>('write')
  const [confirmed, setConfirmed] = useState(false)
  const sent = issue.status === 'sent'

  function addLatest() {
    const block = latest.map((story) => `${story.image ? `[![](${story.image})](${story.url})\n\n` : ''}## [${story.title}](${story.url})\n\n${story.description}\n`).join('\n')
    setBody((current) => `${current.trim()}\n\n${block}`.trim())
  }

  return (
    <form action={action} className="se">
      <input type="hidden" name="id" value={state.id ?? issue.id ?? ''} />
      <input type="hidden" name="body" value={body} />
      <div className="se-main">
        <input className="se-title" name="subject" value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Subject line" aria-label="Subject" required maxLength={150} disabled={sent} />
        <input className="se-desc" name="preheader" defaultValue={issue.preheader} placeholder="Preview text (the grey line inboxes show after the subject)" aria-label="Preview text" maxLength={200} disabled={sent} />
        <div className="se-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'write'} className={tab === 'write' ? 'is-active' : ''} onClick={() => setTab('write')}><PenLine size={14} /> Write</button>
          <button type="button" role="tab" aria-selected={tab === 'preview'} className={tab === 'preview' ? 'is-active' : ''} onClick={() => setTab('preview')}><Eye size={14} /> Preview</button>
          {!sent && latest.length > 0 && <button type="button" className="se-insert" onClick={addLatest}><Sparkles size={14} /> Add our latest {latest.length} stories</button>}
        </div>
        {tab === 'write'
          ? <textarea className="se-body se-body-solo" value={body} onChange={(event) => setBody(event.target.value)} rows={22} disabled={sent} placeholder={'Hi friend,\n\nHere’s what we loved this week…\n\nTip: **bold**, _italic_, ## headings, [links](https://…) and ![pictures](https://…) all work.'} />
          : (
            <div className="nl-preview">
              <div className="nl-inbox"><b>{subject || 'Subject line'}</b><span>{issue.preheader}</span></div>
              <div className="nl-mail"><div className="nl-brand">AFTERHOURS<span>.</span></div><div className="nl-body" dangerouslySetInnerHTML={{ __html: marked.parse(body || '*Nothing written yet.*', { async: false }) as string }} /><div className="nl-foot">You get this because you joined the Afterhours weekly edit. Unsubscribe in one click.</div></div>
            </div>
          )}
      </div>
      <aside className="se-side">
        <div className="ad-card">
          <h3 className="se-h">{sent ? 'Sent' : 'Send'}</h3>
          {!emailReady && <p className="form-feedback has-error">Email isn’t set up yet. Add <code>RESEND_API_KEY</code> in Vercel and redeploy. You can still write and save drafts.</p>}
          {state.error && <p className="form-feedback has-error" role="alert">{state.error}</p>}
          {state.ok && <p className="form-feedback is-ok" role="status">{state.ok}</p>}
          {sent ? <p className="ad-muted">This issue has been sent. Use Duplicate to send a new version.</p> : (
            <>
              <p className="ad-muted">Send yourself a test first, check it on your phone, then send it to everyone.</p>
              <label className="form-check"><input type="checkbox" name="confirm" value="yes" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} /> I’m ready to send this to {subscribers} people</label>
              <Buttons subscribers={subscribers} confirmed={confirmed} />
            </>
          )}
        </div>
      </aside>
    </form>
  )
}
