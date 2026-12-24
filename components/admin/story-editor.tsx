'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { marked } from 'marked'
import { Bold, Eye, Heading2, ImagePlus, Italic, Link2, List, Loader2, PenLine, Quote, Upload, X } from 'lucide-react'
import { saveStory, type StoryState } from '@/lib/actions/stories'
import { CATEGORIES } from '@/lib/site'
import { slugify } from '@/lib/slug'

export type EditableStory = { id?: string; title: string; slug: string; description: string; category: string; format: string; image: string; tags: string; body: string; weeklyPick: boolean; status: string }

/** Shrink a photo in the browser (max 1800px wide, WebP) so uploads are fast and small. */
async function shrink(file: File): Promise<Blob> {
  if (file.type === 'image/gif' || file.size < 350_000) return file
  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap) return file
  const scale = Math.min(1, 1800 / bitmap.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85))
  return blob && blob.size < file.size ? blob : file
}

export async function uploadImage(file: File): Promise<string> {
  const blob = await shrink(file)
  const body = new FormData()
  body.append('file', blob instanceof File ? blob : new File([blob], file.name.replace(/\.\w+$/, '.webp'), { type: blob.type }))
  const response = await fetch('/api/admin/upload', { method: 'POST', body })
  const json = await response.json().catch(() => ({}))
  if (!response.ok || !json.url) throw new Error(json.error ?? 'Upload failed. Try again.')
  return json.url as string
}

function Actions({ status, id }: { status: string; id?: string }) {
  const { pending } = useFormStatus()
  return (
    <div className="se-actions">
      {pending && <Loader2 size={16} className="se-spin" />}
      <button className="ad-button" name="intent" value="save" disabled={pending}>{status === 'published' ? 'Update live story' : 'Save draft'}</button>
      {status === 'published'
        ? <button className="ad-button" name="intent" value="unpublish" disabled={pending}>Unpublish</button>
        : <button className="ad-primary" name="intent" value="publish" disabled={pending}>Publish</button>}
      {id && status === 'published' && <span className="ad-muted">Live</span>}
    </div>
  )
}

export function StoryEditor({ story, savedMessage }: { story: EditableStory; savedMessage?: string }) {
  const [state, action] = useActionState<StoryState, FormData>(saveStory, { ok: savedMessage, id: story.id })
  const [title, setTitle] = useState(story.title)
  const [slug, setSlug] = useState(story.slug)
  const [slugTouched, setSlugTouched] = useState(Boolean(story.slug))
  const [image, setImage] = useState(story.image)
  const [body, setBody] = useState(story.body)
  const [tab, setTab] = useState<'write' | 'preview'>('write')
  const [uploading, setUploading] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const textarea = useRef<HTMLTextAreaElement>(null)
  const coverInput = useRef<HTMLInputElement>(null)
  const inlineInput = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState(story.status)

  useEffect(() => {
    if (state.ok?.startsWith('Published')) setStatus('published')
    if (state.ok?.startsWith('Moved back')) setStatus('draft')
  }, [state])

  // Warn before leaving with unsaved edits.
  const dirty = title !== story.title || body !== story.body || image !== story.image
  useEffect(() => {
    const onLeave = (event: BeforeUnloadEvent) => { if (dirty && !state.ok) event.preventDefault() }
    window.addEventListener('beforeunload', onLeave)
    return () => window.removeEventListener('beforeunload', onLeave)
  }, [dirty, state.ok])

  function wrap(before: string, after = before, placeholder = 'text') {
    const area = textarea.current
    if (!area) return
    const { selectionStart: start, selectionEnd: end } = area
    const selected = body.slice(start, end) || placeholder
    const next = `${body.slice(0, start)}${before}${selected}${after}${body.slice(end)}`
    setBody(next)
    requestAnimationFrame(() => { area.focus(); area.setSelectionRange(start + before.length, start + before.length + selected.length) })
  }
  function linePrefix(prefix: string) {
    const area = textarea.current
    if (!area) return
    const start = body.lastIndexOf('\n', area.selectionStart - 1) + 1
    setBody(`${body.slice(0, start)}${prefix}${body.slice(start)}`)
    requestAnimationFrame(() => area.focus())
  }

  async function onUpload(file: File | undefined, target: 'cover' | 'inline') {
    if (!file) return
    setUploadError(null)
    setUploading(target)
    try {
      const url = await uploadImage(file)
      if (target === 'cover') setImage(url)
      else {
        const area = textarea.current
        const at = area?.selectionStart ?? body.length
        const snippet = `\n\n![${file.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ')}](${url})\n\n`
        setBody(`${body.slice(0, at)}${snippet}${body.slice(at)}`)
      }
    } catch (error) {
      setUploadError((error as Error).message)
    } finally {
      setUploading(null)
    }
  }

  const words = body.split(/\s+/).filter(Boolean).length
  return (
    <form action={action} className="se">
      <input type="hidden" name="id" value={state.id ?? story.id ?? ''} />
      <input type="hidden" name="image" value={image} />
      <input type="hidden" name="body" value={body} />

      <div className="se-main">
        <input className="se-title" name="title" value={title} onChange={(event) => { setTitle(event.target.value); if (!slugTouched) setSlug(slugify(event.target.value)) }} placeholder="Story title" aria-label="Title" required maxLength={160} />
        <textarea className="se-desc" name="description" defaultValue={story.description} placeholder="One line that makes people want to read it (shown on cards and Google)" aria-label="Description" rows={2} required maxLength={300} />

        <div className="se-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'write'} className={tab === 'write' ? 'is-active' : ''} onClick={() => setTab('write')}><PenLine size={14} /> Write</button>
          <button type="button" role="tab" aria-selected={tab === 'preview'} className={tab === 'preview' ? 'is-active' : ''} onClick={() => setTab('preview')}><Eye size={14} /> Preview</button>
          <span className="se-count">{words} words · {Math.max(1, Math.round(words / 220))} min read</span>
        </div>
        {tab === 'write' ? (
          <div className="se-write">
            <div className="se-toolbar" aria-label="Formatting">
              <button type="button" onClick={() => linePrefix('## ')} title="Heading"><Heading2 size={16} /></button>
              <button type="button" onClick={() => wrap('**')} title="Bold"><Bold size={16} /></button>
              <button type="button" onClick={() => wrap('_')} title="Italic"><Italic size={16} /></button>
              <button type="button" onClick={() => linePrefix('> ')} title="Quote"><Quote size={16} /></button>
              <button type="button" onClick={() => linePrefix('- ')} title="List"><List size={16} /></button>
              <button type="button" onClick={() => wrap('[', '](https://)', 'link text')} title="Link"><Link2 size={16} /></button>
              <button type="button" onClick={() => inlineInput.current?.click()} title="Add a picture" disabled={uploading !== null}>{uploading === 'inline' ? <Loader2 size={16} className="se-spin" /> : <ImagePlus size={16} />}</button>
              <input ref={inlineInput} type="file" accept="image/*" hidden onChange={(event) => { void onUpload(event.target.files?.[0], 'inline'); event.target.value = '' }} />
            </div>
            <textarea ref={textarea} className="se-body" value={body} onChange={(event) => setBody(event.target.value)} placeholder={'Start writing…\n\nUse the buttons above for headings, bold, quotes, links and pictures.'} aria-label="Story" rows={22} />
          </div>
        ) : (
          <article className="se-preview article-prose font-serif" dangerouslySetInnerHTML={{ __html: marked.parse(body || '*Nothing written yet.*', { async: false }) as string }} />
        )}
      </div>

      <aside className="se-side">
        <div className="ad-card">
          <h3 className="se-h">Publish</h3>
          <p className="ad-muted">Status: <b>{status === 'published' ? 'Published' : 'Draft'}</b></p>
          {state.error && <p className="form-feedback has-error" role="alert">{state.error}</p>}
          {state.ok && <p className="form-feedback is-ok" role="status">{state.ok}</p>}
          <Actions status={status} id={state.id ?? story.id} />
          {status === 'published' && (state.slug ?? story.slug) && <a className="ad-link" href={`/stories/${state.slug ?? story.slug}`} target="_blank" rel="noreferrer">View on the site ↗</a>}
        </div>

        <div className="ad-card">
          <h3 className="se-h">Cover photo</h3>
          {image ? (
            <div className="se-cover">
              <img src={image} alt="" />
              <button type="button" className="se-cover-remove" onClick={() => setImage('')} aria-label="Remove cover"><X size={14} /></button>
            </div>
          ) : (
            <button type="button" className="se-drop" onClick={() => coverInput.current?.click()} disabled={uploading !== null}
              onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); void onUpload(event.dataTransfer.files?.[0], 'cover') }}>
              {uploading === 'cover' ? <><Loader2 size={20} className="se-spin" /> Uploading…</> : <><Upload size={20} /> Upload or drop a photo</>}
            </button>
          )}
          <input ref={coverInput} type="file" accept="image/*" hidden onChange={(event) => { void onUpload(event.target.files?.[0], 'cover'); event.target.value = '' }} />
          <label className="se-field">…or paste an image link<input value={image.startsWith('/media/') ? '' : image} onChange={(event) => setImage(event.target.value.trim())} placeholder="https://…" /></label>
          {uploadError && <p className="form-feedback has-error">{uploadError}</p>}
        </div>

        <div className="ad-card se-meta">
          <h3 className="se-h">Details</h3>
          <label className="se-field">Section
            <select name="category" defaultValue={story.category || ''} required>
              <option value="" disabled>Choose…</option>
              {CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
          <label className="se-field">Web address
            <span className="se-slug"><small>/stories/</small><input name="slug" value={slug} onChange={(event) => { setSlug(slugify(event.target.value)); setSlugTouched(true) }} placeholder="my-story" /></span>
          </label>
          <label className="se-field">Label <small>(empty = reading time)</small><input name="format" defaultValue={story.format} placeholder="READ / 5 MIN" maxLength={40} /></label>
          <label className="se-field">Tags <small>(comma separated)</small><input name="tags" defaultValue={story.tags} placeholder="football, africa, weekend" /></label>
          <label className="form-check"><input type="checkbox" name="weeklyPick" defaultChecked={story.weeklyPick} /> Weekly pick (featured on the home page)</label>
        </div>
      </aside>
    </form>
  )
}
