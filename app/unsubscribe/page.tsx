import type { Metadata } from 'next'
import Link from 'next/link'
import { prisma } from '@/lib/db'
import { checkUnsubscribe } from '@/lib/server/newsletter'
import { PageShell } from '@/components/page-shell'

export const metadata: Metadata = { title: 'Unsubscribe', robots: { index: false, follow: false } }

async function confirm(form: FormData) {
  'use server'
  const email = String(form.get('e') ?? '').toLowerCase()
  if (email && (await checkUnsubscribe(email, String(form.get('t') ?? '')))) {
    await prisma.newsletterSubscriber.deleteMany({ where: { email } })
    await prisma.user.updateMany({ where: { email }, data: { newsletter: false } })
  }
  const { redirect } = await import('next/navigation')
  redirect('/unsubscribe?done=1')
}

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ e?: string; t?: string; done?: string }> }) {
  const { e, t, done } = await searchParams
  const valid = Boolean(e && t && (await checkUnsubscribe(e, t)))
  return (
    <PageShell crumbs={[{ name: 'Home', href: '/' }, { name: 'Unsubscribe', href: '/unsubscribe' }]}>
      <section className="account-page">
        <div className="account-intro">
          <span className="section-kicker">THE WEEKLY EDIT</span>
          <h1>{done ? <>You’re <em>off the list.</em></> : <>Leave the <em>edit?</em></>}</h1>
          <p>{done ? 'You won’t get any more newsletters from us. You can join again any time from your account.' : valid ? `We’ll stop sending the weekly email to ${e}.` : 'This unsubscribe link is incomplete or has expired.'}</p>
        </div>
        <div className="account-card">
          {done ? <Link className="form-submit" href="/">Back to Afterhours</Link> : valid ? (
            <form action={confirm} className="account-form">
              <input type="hidden" name="e" value={e} />
              <input type="hidden" name="t" value={t} />
              <button className="form-submit" type="submit">Unsubscribe</button>
            </form>
          ) : <p>Sign in and untick the newsletter on <Link href="/account">your account</Link> instead.</p>}
        </div>
      </section>
    </PageShell>
  )
}
