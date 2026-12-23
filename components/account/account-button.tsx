'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

type Me = { name: string; admin: boolean } | null

/** "Join the edit" for visitors; the member's initial (or the dashboard for admins) once signed in. */
export function AccountButton() {
  const [me, setMe] = useState<Me>(null)
  useEffect(() => {
    fetch('/api/me').then((response) => (response.ok ? response.json() : null)).then(setMe).catch(() => {})
  }, [])
  if (!me) return <Link className="header-cta" href="/join">Join the edit</Link>
  return (
    <Link className="header-avatar" href={me.admin ? '/admin' : '/account'} title={me.admin ? 'Dashboard' : 'Your account'} aria-label={me.admin ? 'Open the dashboard' : 'Your account'}>
      {me.name.trim().charAt(0).toUpperCase() || '•'}
    </Link>
  )
}
