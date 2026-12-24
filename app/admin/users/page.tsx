import type { Metadata } from 'next'
import Link from 'next/link'
import { Download } from 'lucide-react'
import { getRange } from '@/lib/admin/range'
import { getKpis, series } from '@/lib/admin/queries'
import { countryName, dateTime, flag, num, timeAgo } from '@/lib/admin/format'
import { spanLabel } from '@/lib/admin/span'
import { isAdminEmail, requireAdmin } from '@/lib/auth'
import { parseUserAgent } from '@/lib/server/request-info'
import { prisma } from '@/lib/db'
import type { Prisma } from '@/lib/generated/prisma/client'
import { setUserBlocked, setUserRole, signOutUser } from '@/lib/actions/admin'
import { Card, Empty, PageTitle, StatCard } from '@/components/admin/ui'
import { RangePicker } from '@/components/admin/range-picker'

export const metadata: Metadata = { title: 'Users & logins' }

const SORTS: Record<string, { label: string; order: Prisma.UserOrderByWithRelationInput }> = {
  newest: { label: 'Newest', order: { createdAt: 'desc' } },
  oldest: { label: 'Oldest', order: { createdAt: 'asc' } },
  login: { label: 'Last sign-in', order: { lastLoginAt: { sort: 'desc', nulls: 'last' } } },
  seen: { label: 'Last seen', order: { lastSeenAt: { sort: 'desc', nulls: 'last' } } },
  logins: { label: 'Most sign-ins', order: { loginCount: 'desc' } },
  name: { label: 'Name A–Z', order: { name: 'asc' } },
}
const KINDS = { all: 'All activity', register: 'Sign-ups', login: 'Sign-ins', failed: 'Failed sign-ins', logout: 'Sign-outs' } as const
const PAGE = 50
const KIND_TAG: Record<string, string> = { register: 'Sign-up', login: 'Sign-in', failed: 'Failed sign-in', logout: 'Sign-out' }
const describe = (ua: string | null) => {
  if (!ua) return '—'
  const { browser, os, device } = parseUserAgent(ua)
  return `${browser} on ${os} · ${device}`
}

type Params = { range?: string; sort?: string; q?: string; page?: string; kind?: string }

export default async function UsersPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams
  const me = await requireAdmin()
  const range = getRange(params.range)
  const sort = params.sort && params.sort in SORTS ? params.sort : 'newest'
  const kind = params.kind && params.kind in KINDS ? params.kind : 'all'
  const q = params.q?.trim() ?? ''
  const page = Math.max(1, Number(params.page) || 1)
  const where: Prisma.UserWhereInput = q ? { OR: [{ email: { contains: q, mode: 'insensitive' } }, { name: { contains: q, mode: 'insensitive' } }] } : {}

  const [kpis, signups, logins, users, matching, activeMonth, events] = await Promise.all([
    getKpis(range),
    series(range, 'users'),
    series(range, 'login_events', 'count', undefined),
    prisma.user.findMany({ where, orderBy: SORTS[sort].order, take: PAGE, skip: (page - 1) * PAGE, include: { _count: { select: { sessions: true } } } }),
    prisma.user.count({ where }),
    prisma.user.count({ where: { lastSeenAt: { gte: new Date(Date.now() - 30 * 86_400_000) } } }),
    prisma.loginEvent.findMany({ where: { createdAt: { gte: range.start, lt: range.end }, ...(kind !== 'all' ? { kind } : {}) }, orderBy: { createdAt: 'desc' }, take: 40 }),
  ])

  const link = (changes: Partial<Params>) => {
    const next = new URLSearchParams(Object.entries({ range: range.key, sort, q, kind, ...changes }).filter(([, value]) => value) as [string, string][])
    return `/admin/users?${next}`
  }

  return (
    <>
      <PageTitle title="Users & logins" description="Everyone who joined, when they last signed in, and every sign-in attempt. Make someone an admin or block an account from the list.">
        <a className="ad-button" href="/admin/export/users"><Download size={14} /> Users CSV</a>
        <a className="ad-button" href="/admin/export/newsletter"><Download size={14} /> Newsletter CSV</a>
      </PageTitle>
      <RangePicker value={range.key} span={spanLabel(range)} />

      <div className="ad-grid">
        <StatCard title="New sign-ups" value={kpis.signups.current} previous={kpis.signups.previous} series={signups} labels={range.labels} />
        <StatCard title="Sign-in activity" hint="Sign-ups, sign-ins, failed attempts and sign-outs" value={logins.current.reduce((a, b) => a + b, 0)} previous={logins.previous.reduce((a, b) => a + b, 0)} series={logins} labels={range.labels} />
        <Card title="Members">
          <dl className="ad-glance">
            <div><dt>Total members</dt><dd>{num(matching)}{q ? ' matching' : ''}</dd></div>
            <div><dt>Active in the last 30 days</dt><dd>{num(activeMonth)}</dd></div>
            <div><dt>Sign-ins this period</dt><dd>{num(kpis.logins.current)}</dd></div>
          </dl>
        </Card>
      </div>

      <Card title={q ? `Members matching “${q}”` : 'All members'} action={
        <div className="ad-tabs">
          {Object.entries(SORTS).map(([key, value]) => <Link key={key} href={link({ sort: key, page: undefined })} className={sort === key ? 'is-active' : ''}>{value.label}</Link>)}
        </div>
      }>
        <form className="ad-inline-search" action="/admin/users">
          <input type="hidden" name="sort" value={sort} />
          <input type="hidden" name="range" value={range.key} />
          <input name="q" defaultValue={q} placeholder="Search name or email" aria-label="Search members" />
          <button className="ad-button" type="submit">Search</button>
          {q && <Link className="ad-link" href={link({ q: undefined })}>Clear</Link>}
        </form>
        {users.length ? (
          <table className="ad-table">
            <thead><tr><th>Member</th><th>Joined</th><th>Last sign-in</th><th>Last seen</th><th>Sign-ins</th><th>Loves</th><th /></tr></thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <span className="ad-person">
                      <span className="ad-avatar">{user.name.charAt(0).toUpperCase()}</span>
                      <span><b>{user.name}{isAdminEmail(user.email) ? <span className="ad-tag is-admin" title="Set in ADMIN_EMAILS">owner</span> : user.role === 'admin' ? <span className="ad-tag is-admin">admin</span> : null}{user.blockedAt && <span className="ad-tag is-failed">blocked</span>}</b><small>{user.email}</small><small>{flag(user.country)} {countryName(user.country)}{user.newsletter ? ' · newsletter' : ''}</small></span>
                    </span>
                  </td>
                  <td title={dateTime(user.createdAt)}>{timeAgo(user.createdAt)}</td>
                  <td title={user.lastLoginAt ? dateTime(user.lastLoginAt) : ''}>{timeAgo(user.lastLoginAt)}</td>
                  <td>{timeAgo(user.lastSeenAt)}</td>
                  <td>{num(user.loginCount)}</td>
                  <td><small>{user.favorites.join(', ') || '—'}</small></td>
                  <td>
                    <div className="ad-row-actions">
                      {user._count.sessions > 0 && <form action={signOutUser}><input type="hidden" name="id" value={user.id} /><button className="ad-link" type="submit" title={`${user._count.sessions} active session(s)`}>Sign out</button></form>}
                      {user.id !== me.id && !isAdminEmail(user.email) && !user.blockedAt && (
                        <form action={setUserRole}><input type="hidden" name="id" value={user.id} /><input type="hidden" name="role" value={user.role === 'admin' ? 'member' : 'admin'} /><button className="ad-link" type="submit">{user.role === 'admin' ? 'Remove admin' : 'Make admin'}</button></form>
                      )}
                      {user.id !== me.id && !isAdminEmail(user.email) && (
                        <form action={setUserBlocked}><input type="hidden" name="id" value={user.id} /><input type="hidden" name="block" value={user.blockedAt ? '0' : '1'} /><button className={`ad-link ${user.blockedAt ? '' : 'is-danger'}`} type="submit" title={user.blockedAt ? '' : 'Signs them out, hides their comments and stops them signing in'}>{user.blockedAt ? 'Unblock' : 'Block'}</button></form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty>{q ? 'No member matches that search.' : 'No one has joined yet.'}</Empty>}
        {matching > PAGE && (
          <div className="ad-pager">
            {page > 1 && <Link className="ad-button" href={link({ page: String(page - 1) })}>← Newer</Link>}
            <span>Page {page} of {Math.ceil(matching / PAGE)}</span>
            {page * PAGE < matching && <Link className="ad-button" href={link({ page: String(page + 1) })}>Older →</Link>}
          </div>
        )}
      </Card>

      <Card title="Sign-in activity" action={
        <div className="ad-tabs">
          {Object.entries(KINDS).map(([key, label]) => <Link key={key} href={link({ kind: key })} className={kind === key ? 'is-active' : ''}>{label}</Link>)}
        </div>
      }>
        {events.length ? (
          <table className="ad-table">
            <thead><tr><th>When</th><th>What</th><th>Email</th><th>Where</th><th>Device</th></tr></thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td>{dateTime(event.createdAt)}</td>
                  <td><span className={`ad-tag is-${event.kind}`}>{KIND_TAG[event.kind] ?? event.kind}</span></td>
                  <td>{event.email}</td>
                  <td>{flag(event.country)} {countryName(event.country)}{event.ip ? <small> · {event.ip}</small> : null}</td>
                  <td title={event.userAgent ?? ''}>{describe(event.userAgent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty>No sign-in activity in this period.</Empty>}
      </Card>
    </>
  )
}
