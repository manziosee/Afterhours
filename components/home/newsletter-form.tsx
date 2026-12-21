'use client'

import { useState, type FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'

export function NewsletterForm() {
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [hasError, setHasError] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    const formData = new FormData(form)
    setPending(true)
    setMessage('')
    setHasError(false)

    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.get('email'), website: formData.get('website') }),
      })
      const result = await response.json() as { message?: string }
      if (!response.ok) throw new Error(result.message || 'We couldn’t save your signup just now. Please try again.')
      form.reset()
      setMessage(result.message || 'You’re on the list.')
    } catch (error) {
      setHasError(true)
      setMessage(error instanceof Error ? error.message : 'We couldn’t save your signup just now. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="newsletter-form" onSubmit={handleSubmit}>
      <label htmlFor="newsletter-email">YOUR EMAIL ADDRESS</label>
      <div className="email-field">
        <input id="newsletter-email" name="email" type="email" autoComplete="email" maxLength={254} required placeholder="you@somewhere.com" disabled={pending} />
        <button type="submit" aria-label="Join the newsletter" disabled={pending}><ArrowRight size={20} /></button>
      </div>
      <div className="newsletter-trap" aria-hidden="true"><label htmlFor="newsletter-website">Leave this field empty</label><input id="newsletter-website" name="website" type="text" tabIndex={-1} autoComplete="off" /></div>
      <small>By joining, you agree to receive the occasional Afterhours dispatch.</small>
      <p className={`newsletter-feedback ${hasError ? 'has-error' : ''}`} role={hasError ? 'alert' : 'status'} aria-live="polite">{pending ? 'Adding you to the list…' : message}</p>
    </form>
  )
}
