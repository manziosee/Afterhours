import type { Metadata } from 'next'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { getAllStories } from '@/lib/content'
import { prisma } from '@/lib/db'
import { Prisma } from '@/lib/generated/prisma/client'
import { num, timeAgo } from '@/lib/admin/format'
import { Card, Empty, PageTitle, sectionColor } from '@/components/admin/ui'
import { ActionForm } from '@/components/admin/action-form'
import { publishDailyBriefing } from '@/lib/actions/stories'
import { localDate } from '@/lib/server/daily-story'

export const metadata: Metadata = { title: 'Stories' }

export default async function StoriesPage() {
  const [stories, views] = await Promise.all([
    getAllStories(),
    prisma.$queryRaw<Array<{ path: string; views: number }>>(Prisma.sql`SELECT path, count(*)::int AS views FROM page_views WHERE path LIKE '/stories/%' GROUP BY path`),
  ])
  const viewsFor = new Map(views.map((row) => [row.path, Number(row.views)]))
  const sorted = [...stories].sort((a, b) => (a.data.status === b.data.status ? b.data.date.localeCompare(a.data.date) : a.data.status === 'draft' ? -1 : 1))

  return (
    <>
      <PageTitle title="Stories" description="Write, edit and publish stories. Published stories show on the home page, their section, the RSS feed and Google.">
        <Link className="ad-primary" href="/admin/stories/new"><Plus size={15} /> New story</Link>
      </PageTitle>
      <Card title="Today’s briefing" hint="Written automatically every morning from live results, charts, box office, markets and Wikipedia news">
        {(() => {
          const today = stories.find((story) => story.slug === `today-${localDate()}`)
          return (
            <div className="ad-daily">
              <p className="ad-muted">{today ? <>Published today: <Link className="ad-link" href={`/stories/${today.slug}`} target="_blank">{today.title}</Link>. Edit it like any story below, or rebuild it with the latest numbers.</> : 'Not published yet today. It publishes itself at about 05:30 Kigali time, or now:'}</p>
              <ActionForm action={publishDailyBriefing} submit={today ? 'Rebuild with latest data' : 'Publish today’s briefing now'} pending="Writing…">
                {today && <input type="hidden" name="rebuild" value="1" />}
              </ActionForm>
            </div>
          )
        })()}
      </Card>
      <Card>
        {sorted.length ? (
          <table className="ad-table">
            <thead><tr><th>Story</th><th>Section</th><th>Status</th><th>Date</th><th>Views</th><th /></tr></thead>
            <tbody>
              {sorted.map((story) => (
                <tr key={story.slug}>
                  <td>
                    <span className="ad-person">
                      {story.data.image ? <img className="ad-thumb" src={story.data.image} alt="" /> : <span className="ad-thumb" />}
                      <span><b>{story.title}</b><small>/stories/{story.slug}</small></span>
                    </span>
                  </td>
                  <td><span className="ad-page"><i style={{ background: sectionColor(story.data.category) }} /><span>{story.data.category}</span></span></td>
                  <td><span className={`ad-tag ${story.data.status === 'published' ? 'is-ok' : 'is-warn'}`}>{story.data.status === 'published' ? 'Published' : 'Draft'}</span></td>
                  <td>{timeAgo(story.data.date)}</td>
                  <td>{num(viewsFor.get(`/stories/${story.slug}`) ?? 0)}</td>
                  <td>
                    {story.source === 'dashboard' && story.id
                      ? <Link className="ad-link" href={`/admin/stories/${story.id}`}>Edit</Link>
                      : <span className="ad-muted" title="Written as a file in content/stories">File</span>}
                    {story.data.status === 'published' && <> · <a className="ad-link" href={`/stories/${story.slug}`} target="_blank" rel="noreferrer">View</a></>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty>No stories yet. <Link href="/admin/stories/new">Write the first one</Link>.</Empty>}
      </Card>
    </>
  )
}
