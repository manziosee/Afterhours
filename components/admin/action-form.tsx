'use client'

import { useActionState } from 'react'

type Result = { ok?: string; error?: string }

/** A small form for a server action that reports back "sent" or what went wrong. */
export function ActionForm({ action, submit, pending = 'Working…', className, children }: { action: (state: Result, form: FormData) => Promise<Result>; submit: string; pending?: string; className?: string; children?: React.ReactNode }) {
  const [state, run, busy] = useActionState(action, {})
  return (
    <form action={run} className={className}>
      {children}
      <div className="ad-action-row">
        <button className="ad-button is-primary" type="submit" disabled={busy}>{busy ? pending : submit}</button>
        {state.ok && <span className="ad-ok" role="status">{state.ok}</span>}
        {state.error && <span className="ad-err" role="alert">{state.error}</span>}
      </div>
    </form>
  )
}
