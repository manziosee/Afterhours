import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { PageShell } from '@/components/page-shell'
import { JoinForm } from '@/components/account/forms'
import { getCurrentUser } from '@/lib/auth'

export const metadata: Metadata = { title: 'Join the edit', description: 'Create a free Afterhours account: pick what you love and get the weekly edit.', alternates: { canonical: '/join' } }

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  if (await getCurrentUser()) redirect('/account')
  return (
    <PageShell crumbs={[{ name: 'Home', href: '/' }, { name: 'Join', href: '/join' }]}>
      <section className="account-page">
        <div className="account-intro">
          <span className="section-kicker">FREE · TAKES 20 SECONDS</span>
          <h1>Join the <em>edit.</em></h1>
          <p>Tell us what you love — movies, music, sport, money and more — and get one good email a week. Leave whenever you like.</p>
        </div>
        <div className="account-card">
          <JoinForm next={next} />
          <p className="account-switch">Already have an account? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`}>Sign in</Link></p>
        </div>
      </section>
    </PageShell>
  )
}
