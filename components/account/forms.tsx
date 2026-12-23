'use client'

import { useActionState, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { changePassword, deleteAccount, join, login, sendSuggestion, updateProfile, type FormState } from '@/lib/actions/account'
import { CATEGORIES, categoryMeta } from '@/lib/site'

function Submit({ children, pendingText, danger }: { children: React.ReactNode; pendingText: string; danger?: boolean }) {
  const { pending } = useFormStatus()
  return <button className={`form-submit ${danger ? 'is-danger' : ''}`} type="submit" disabled={pending}>{pending ? pendingText : children}</button>
}

function Feedback({ state }: { state: FormState }) {
  if (state.error) return <p className="form-feedback has-error" role="alert">{state.error}</p>
  if (state.ok) return <p className="form-feedback is-ok" role="status">{state.ok}</p>
  return null
}

function Trap() {
  return <div className="newsletter-trap" aria-hidden="true"><label htmlFor="form-website">Leave this field empty</label><input id="form-website" name="website" type="text" tabIndex={-1} autoComplete="off" /></div>
}

function Favorites({ selected = [] }: { selected?: string[] }) {
  return (
    <fieldset className="form-favorites">
      <legend>What do you come here for?</legend>
      <div>
        {CATEGORIES.map((category) => (
          <label key={category} style={{ '--accent': categoryMeta[category].accent } as React.CSSProperties}>
            <input type="checkbox" name="favorites" value={category} defaultChecked={selected.includes(category)} />
            <span>{category}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function JoinForm({ next }: { next?: string }) {
  const [state, action] = useActionState(join, {})
  return (
    <form action={action} className="account-form">
      <input type="hidden" name="next" value={next ?? ''} />
      <label>Your name<input name="name" autoComplete="name" required maxLength={80} defaultValue={state.fields?.name} /></label>
      <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} defaultValue={state.fields?.email} /></label>
      <label>Password<input name="password" type="password" autoComplete="new-password" required minLength={8} /><small>At least 8 characters.</small></label>
      <Favorites />
      <label className="form-check"><input type="checkbox" name="newsletter" defaultChecked /> Send me the weekly edit by email</label>
      <Trap />
      <Feedback state={state} />
      <Submit pendingText="Creating your account…">Join the edit</Submit>
    </form>
  )
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(login, {})
  return (
    <form action={action} className="account-form">
      <input type="hidden" name="next" value={next ?? ''} />
      <label>Email<input name="email" type="email" autoComplete="email" required defaultValue={state.fields?.email} /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      <Feedback state={state} />
      <Submit pendingText="Signing in…">Sign in</Submit>
    </form>
  )
}

export function ProfileForm({ name, bio, favorites, newsletter }: { name: string; bio: string; favorites: string[]; newsletter: boolean }) {
  const [state, action] = useActionState(updateProfile, {})
  return (
    <form action={action} className="account-form">
      <label>Name<input name="name" required maxLength={80} defaultValue={name} /></label>
      <label>About you<textarea name="bio" maxLength={280} rows={3} defaultValue={bio} placeholder="Films, records and teams you can’t stop talking about." /></label>
      <Favorites selected={favorites} />
      <label className="form-check"><input type="checkbox" name="newsletter" defaultChecked={newsletter} /> Send me the weekly edit by email</label>
      <Feedback state={state} />
      <Submit pendingText="Saving…">Save changes</Submit>
    </form>
  )
}

export function PasswordForm() {
  const [state, action] = useActionState(changePassword, {})
  const [show, setShow] = useState(false)
  const type = show ? 'text' : 'password'
  return (
    <form action={action} className="account-form" key={state.ok ? 'done' : 'form'}>
      <label>Current password<input name="current" type={type} autoComplete="current-password" required /></label>
      <label>New password<input name="password" type={type} autoComplete="new-password" required minLength={8} maxLength={200} /><small>At least 8 characters. Longer is safer.</small></label>
      <label>Repeat new password<input name="confirm" type={type} autoComplete="new-password" required minLength={8} maxLength={200} /></label>
      <label className="form-check"><input type="checkbox" checked={show} onChange={(event) => setShow(event.target.checked)} /> Show passwords</label>
      <Feedback state={state} />
      <Submit pendingText="Changing…">Change password</Submit>
    </form>
  )
}

export function DeleteForm() {
  const [state, action] = useActionState(deleteAccount, {})
  return (
    <form action={action} className="account-form">
      <label>Type DELETE to remove your account for good<input name="confirm" autoComplete="off" required /></label>
      <Feedback state={state} />
      <Submit pendingText="Deleting…" danger>Delete my account</Submit>
    </form>
  )
}

export function SuggestionForm({ name, email, page }: { name?: string; email?: string; page?: string }) {
  const [state, action] = useActionState(sendSuggestion, {})
  if (state.ok) return <div className="suggest-done"><strong>{state.ok}</strong><p>We read every one. If you left an email, we may write back.</p><a href="/suggest" className="form-submit">Send another</a></div>
  return (
    <form action={action} className="account-form">
      <input type="hidden" name="page" value={page ?? ''} />
      <fieldset className="form-favorites">
        <legend>What is it about?</legend>
        <div>
          {['Idea', 'Content', 'Bug', 'Other'].map((category) => (
            <label key={category}><input type="radio" name="category" value={category} defaultChecked={(state.fields?.category ?? 'Idea') === category} /><span>{category === 'Content' ? 'Something to cover' : category === 'Bug' ? 'Something is broken' : category}</span></label>
          ))}
        </div>
      </fieldset>
      <label>Your suggestion<textarea name="message" required minLength={10} maxLength={2000} rows={6} defaultValue={state.fields?.message} placeholder="I’d love to see…" /></label>
      <div className="form-row">
        <label>Name <small>(optional)</small><input name="name" maxLength={80} defaultValue={state.fields?.name ?? name} /></label>
        <label>Email <small>(optional, if you want a reply)</small><input name="email" type="email" maxLength={254} defaultValue={state.fields?.email ?? email} /></label>
      </div>
      <Trap />
      <Feedback state={state} />
      <Submit pendingText="Sending…">Send suggestion</Submit>
    </form>
  )
}
