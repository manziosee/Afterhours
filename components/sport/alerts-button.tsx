'use client'

import { useEffect, useState } from 'react'
import { Bell, BellOff, BellRing } from 'lucide-react'
import { alertsSupported, currentAlertSubscription, disableAlerts, enableAlerts } from '@/lib/follows'

/** Turn score alerts for followed teams on or off in this browser. */
export function AlertsButton() {
  const [state, setState] = useState<'loading' | 'off' | 'on' | 'unsupported'>('loading')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!alertsSupported()) { setState('unsupported'); return }
    currentAlertSubscription().then((sub) => setState(sub && Notification.permission === 'granted' ? 'on' : 'off')).catch(() => setState('off'))
  }, [])

  if (state === 'loading') return null
  const toggle = async () => {
    setBusy(true); setError('')
    try {
      if (state === 'on') { await disableAlerts(); setState('off') }
      else { await enableAlerts(); setState('on') }
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Something went wrong.')
    } finally { setBusy(false) }
  }

  return (
    <span className="alerts-toggle">
      <button type="button" className={`follow-button ${state === 'on' ? 'is-following' : ''}`} onClick={toggle} disabled={busy || state === 'unsupported'} aria-pressed={state === 'on'} title={state === 'unsupported' ? 'On iPhone, add Afterhours to your Home Screen to get alerts.' : 'Kick-off, every score and full time for the teams you follow.'}>
        {state === 'on' ? <BellRing size={15} /> : state === 'unsupported' ? <BellOff size={15} /> : <Bell size={15} />}
        {state === 'on' ? 'Score alerts on' : 'Get score alerts'}
      </button>
      {error && <small role="alert">{error}</small>}
    </span>
  )
}
