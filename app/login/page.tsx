import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { PageShell } from '@/components/page-shell'
import { LoginForm } from '@/components/account/forms'
import { getCurrentUser } from '@/lib/auth'

export const metadata: Metadata = { title: 'Sign in', robots: { index: false, follow: true }, alternates: { canonical: '/login' } }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  if (await getCurrentUser()) redirect(next?.startsWith('/') && !next.startsWith('//') ? next : '/account')
  return (
    <PageShell crumbs={[{ name: 'Home', href: '/' }, { name: 'Sign in', href: '/login' }]}>
      <section className="account-page">
        <div className="account-intro">
          <span className="section-kicker">WELCOME BACK</span>
          <h1>Sign <em>in.</em></h1>
          <p>Pick up where you left off.</p>
        </div>
        <div className="account-card">
          <LoginForm next={next} />
          <p className="account-switch">New here? <Link href={`/join${next ? `?next=${encodeURIComponent(next)}` : ''}`}>Join the edit</Link></p>
        </div>
      </section>
    </PageShell>
  )
}
