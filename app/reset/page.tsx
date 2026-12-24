import type { Metadata } from 'next'
import Link from 'next/link'
import { PageShell } from '@/components/page-shell'
import { ResetForm } from '@/components/account/forms'

export const metadata: Metadata = { title: 'Choose a new password', robots: { index: false, follow: false } }

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams
  return (
    <PageShell crumbs={[{ name: 'Home', href: '/' }, { name: 'New password', href: '/reset' }]}>
      <section className="account-page">
        <div className="account-intro">
          <span className="section-kicker">ALMOST THERE</span>
          <h1>Choose a new <em>password.</em></h1>
          <p>After this you’ll be signed in, and every other device will be signed out.</p>
        </div>
        <div className="account-card">
          {token ? <ResetForm token={token} /> : <p>This link is incomplete. <Link href="/forgot">Ask for a new one</Link>.</p>}
        </div>
      </section>
    </PageShell>
  )
}
