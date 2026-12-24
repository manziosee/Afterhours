import type { Metadata } from 'next'
import Link from 'next/link'
import { Eye, EyeOff, Trash2 } from 'lucide-react'
import { prisma } from '@/lib/db'
import { dateTime, num } from '@/lib/admin/format'
import { moderateComment } from '@/lib/actions/admin'
import { Card, Empty, PageTitle, StatCard } from '@/components/admin/ui'

export const metadata: Metadata = { title: 'Comments' }

const TABS = { all: 'Showing', hidden: 'Hidden' } as const

export default async function CommentsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: raw } = await searchParams
  const tab = raw === 'hidden' ? 'hidden' : 'all'
  const week = new Date(Date.now() - 7 * 86_400_000)
  const [comments, total, hidden, thisWeek, reactions, topReacted] = await Promise.all([
    prisma.comment.findMany({ where: { hidden: tab === 'hidden' }, orderBy: { createdAt: 'desc' }, take: 100, include: { user: { select: { name: true, email: true } } } }),
    prisma.comment.count({ where: { hidden: false } }),
    prisma.comment.count({ where: { hidden: true } }),
    prisma.comment.count({ where: { createdAt: { gte: week } } }),
    prisma.reaction.count(),
    prisma.reaction.groupBy({ by: ['storySlug', 'emoji'], _count: { _all: true }, orderBy: { _count: { storySlug: 'desc' } }, take: 30 }),
  ])
  // Fold reactions into one row per story.
  const byStory = new Map<string, { total: number; emojis: string[] }>()
  for (const row of topReacted) {
    const entry = byStory.get(row.storySlug) ?? { total: 0, emojis: [] }
    entry.total += row._count._all
    entry.emojis.push(`${row.emoji} ${row._count._all}`)
    byStory.set(row.storySlug, entry)
  }
  const stories = [...byStory.entries()].sort((a, b) => b[1].total - a[1].total).slice(0, 8)

  return (
    <>
      <PageTitle title="Comments" description="What members say under stories, and how readers react. Hide anything that doesn’t belong." />
      <div className="ad-grid">
        <Card title="Comments showing"><p className="ad-big">{num(total)}</p><p className="ad-muted">{num(thisWeek)} in the last 7 days</p></Card>
        <Card title="Hidden"><p className="ad-big">{num(hidden)}</p><p className="ad-muted">Hidden by you or from blocked members</p></Card>
        <Card title="Reactions"><p className="ad-big">{num(reactions)}</p><p className="ad-muted">❤️ 🔥 👏 😂 🤯 taps on stories</p></Card>
      </div>

      <div className="ad-grid ad-grid-2">
        <Card title="Latest comments" action={<div className="ad-tabs">{Object.entries(TABS).map(([key, label]) => <Link key={key} href={`/admin/comments?tab=${key}`} className={tab === key ? 'is-active' : ''}>{label}</Link>)}</div>}>
          {comments.length ? (
            <ul className="ad-comments">
              {comments.map((comment) => (
                <li key={comment.id}>
                  <div className="ad-comment-head">
                    <b>{comment.user.name}</b><small>{comment.user.email} · {dateTime(comment.createdAt)}</small>
                  </div>
                  <p>{comment.body}</p>
                  <div className="ad-row-actions">
                    <Link className="ad-link" href={`/stories/${comment.storySlug}`} target="_blank">/{comment.storySlug}</Link>
                    <form action={moderateComment}><input type="hidden" name="id" value={comment.id} /><input type="hidden" name="action" value={comment.hidden ? 'show' : 'hide'} /><button className="ad-link" type="submit">{comment.hidden ? <><Eye size={13} /> Show</> : <><EyeOff size={13} /> Hide</>}</button></form>
                    <form action={moderateComment}><input type="hidden" name="id" value={comment.id} /><input type="hidden" name="action" value="delete" /><button className="ad-link is-danger" type="submit"><Trash2 size={13} /> Delete</button></form>
                  </div>
                </li>
              ))}
            </ul>
          ) : <Empty>{tab === 'hidden' ? 'No hidden comments.' : 'No comments yet. Members can comment at the bottom of every story.'}</Empty>}
        </Card>
        <Card title="Most-reacted stories">
          {stories.length ? (
            <table className="ad-table">
              <thead><tr><th>Story</th><th>Reactions</th></tr></thead>
              <tbody>{stories.map(([slug, entry]) => <tr key={slug}><td><Link className="ad-link" href={`/stories/${slug}`} target="_blank">{slug}</Link></td><td>{entry.emojis.join('  ')}</td></tr>)}</tbody>
            </table>
          ) : <Empty>No reactions yet.</Empty>}
        </Card>
      </div>
    </>
  )
}
