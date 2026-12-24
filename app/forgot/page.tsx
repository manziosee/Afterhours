import type { Metadata } from 'next'
import Link from 'next/link'
import { PageShell } from '@/components/page-shell'
import { ForgotForm } from '@/components/account/forms'

export const metadata: Metadata = { title: 'Forgot your password?', robots: { index: false, follow: false } }

export default function ForgotPage() {
  return (
    <PageShell crumbs={[{ name: 'Home', href: '/' }, { name: 'Sign in', href: '/login' }, { name: 'Forgot password', href: '/forgot' }]}>
      <section className="account-page">
        <div className="account-intro">
          <span className="section-kicker">IT HAPPENS</span>
          <h1>Forgot your <em>password?</em></h1>
          <p>Enter the email you joined with and we’ll send you a link to choose a new one.</p>
        </div>
        <div className="account-card">
          <ForgotForm />
          <p className="account-switch">Remembered it? <Link href="/login">Sign in</Link></p>
        </div>
      </section>
    </PageShell>
  )
}
