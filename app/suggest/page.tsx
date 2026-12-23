import type { Metadata } from 'next'
import { PageShell } from '@/components/page-shell'
import { SuggestionForm } from '@/components/account/forms'
import { getCurrentUser } from '@/lib/auth'

export const metadata: Metadata = { title: 'Suggest something', description: 'Tell the Afterhours team what to cover next, what to build, or what is broken.', alternates: { canonical: '/suggest' } }

export default async function SuggestPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const [user, { from }] = await Promise.all([getCurrentUser(), searchParams])
  return (
    <PageShell crumbs={[{ name: 'Home', href: '/' }, { name: 'Suggest', href: '/suggest' }]}>
      <section className="account-page">
        <div className="account-intro">
          <span className="section-kicker">YOUR SAY</span>
          <h1>Got an <em>idea?</em></h1>
          <p>A team, artist or film we should follow? A feature you wish we had? Something broken? Tell us — the team reads every message.</p>
        </div>
        <div className="account-card"><SuggestionForm name={user?.name} email={user?.email} page={from} /></div>
      </section>
    </PageShell>
  )
}
