import type { Metadata } from 'next'
import Link from 'next/link'
import { Trash2 } from 'lucide-react'
import { countryName, dateTime, flag, num } from '@/lib/admin/format'
import { prisma } from '@/lib/db'
import { deleteSuggestion, replySuggestion, updateSuggestion } from '@/lib/actions/admin'
import { ActionForm } from '@/components/admin/action-form'
import { Card, Empty, PageTitle } from '@/components/admin/ui'

export const metadata: Metadata = { title: 'Suggestions' }

const STATUSES = { new: 'New', planned: 'Planned', done: 'Done', dismissed: 'Dismissed' } as const

export default async function SuggestionsPage({ searchParams }: { searchParams: Promise<{ status?: string; category?: string }> }) {
  const params = await searchParams
  const status = params.status && params.status in STATUSES ? params.status : 'new'
  const [suggestions, counts] = await Promise.all([
    prisma.suggestion.findMany({ where: { status, ...(params.category ? { category: params.category } : {}) }, orderBy: { createdAt: 'desc' }, take: 100 }),
    prisma.suggestion.groupBy({ by: ['status'], _count: { _all: true } }),
  ])
  const count = (key: string) => counts.find((row) => row.status === key)?._count._all ?? 0

  return (
    <>
      <PageTitle title="Suggestions" description="Ideas, requests and bug reports sent from the Suggest page.">
        <a className="ad-button" href="/suggest" target="_blank" rel="noreferrer">Open the form</a>
      </PageTitle>
      <div className="ad-tabs ad-tabs-lg">
        {Object.entries(STATUSES).map(([key, label]) => <Link key={key} href={`/admin/suggestions?status=${key}`} className={status === key ? 'is-active' : ''}>{label} <span>{num(count(key))}</span></Link>)}
      </div>

      {suggestions.length ? (
        <div className="ad-suggestions">
          {suggestions.map((item) => (
            <Card key={item.id}>
              <div className="ad-suggestion-head">
                <span className={`ad-tag is-${item.category.toLowerCase()}`}>{item.category === 'Content' ? 'Cover this' : item.category}</span>
                <small>{dateTime(item.createdAt)} · {flag(item.country)} {countryName(item.country)}{item.page ? ` · from ${item.page}` : ''}</small>
              </div>
              <p className="ad-suggestion-text">{item.message}</p>
              <p className="ad-suggestion-who">{item.name ?? 'Anonymous'}{item.email && <> · <a href={`mailto:${item.email}?subject=${encodeURIComponent('Your Afterhours suggestion')}`}>{item.email}</a></>}{item.userId && <span className="ad-tag">member</span>}</p>
              {item.reply && <div className="ad-reply-sent"><small>You replied {item.repliedAt ? dateTime(item.repliedAt) : ''}</small><p>{item.reply}</p></div>}
              {item.email && (
                <details className="ad-reply">
                  <summary>{item.reply ? 'Reply again' : `Reply to ${item.name?.split(' ')[0] ?? 'them'} by email`}</summary>
                  <ActionForm action={replySuggestion} submit="Send reply" pending="Sending…">
                    <input type="hidden" name="id" value={item.id} />
                    <textarea name="reply" rows={4} maxLength={5000} required placeholder={`Hi${item.name ? ` ${item.name.split(' ')[0]}` : ''}, thanks for…`} aria-label="Your reply" />
                  </ActionForm>
                </details>
              )}
              <form action={updateSuggestion} className="ad-suggestion-form">
                <input type="hidden" name="id" value={item.id} />
                <input name="note" defaultValue={item.adminNote ?? ''} placeholder="Private note (optional)" aria-label="Private note" />
                <select name="status" defaultValue={item.status} aria-label="Status">
                  {Object.entries(STATUSES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
                <button className="ad-button" type="submit">Save</button>
              </form>
              <form action={deleteSuggestion} className="ad-suggestion-delete">
                <input type="hidden" name="id" value={item.id} />
                <button className="ad-link is-danger" type="submit"><Trash2 size={13} /> Delete</button>
              </form>
            </Card>
          ))}
        </div>
      ) : <Card><Empty>{status === 'new' ? 'No new suggestions. Visitors can send one from the “Suggest” link in the footer.' : `Nothing marked “${STATUSES[status as keyof typeof STATUSES]}”.`}</Empty></Card>}
    </>
  )
}
