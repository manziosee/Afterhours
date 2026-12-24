import { prisma } from '@/lib/db'
import { adminEmails } from '@/lib/auth'
import { startOfLocalDay, TIMEZONE } from '@/lib/admin/range'
import { countryName, flag, num } from '@/lib/admin/format'
import { absoluteUrl } from '@/lib/site'
import { button, escapeHtml as esc, layout, sendEmail } from './email'
import { getSetting, setSetting, throttle } from './settings'

export type AlertPrefs = { errors: boolean; suggestions: boolean; weekly: boolean }
const DEFAULTS: AlertPrefs = { errors: true, suggestions: true, weekly: true }

export async function getAlertPrefs(): Promise<AlertPrefs> {
  try { return { ...DEFAULTS, ...JSON.parse((await getSetting('alerts')) ?? '{}') } } catch { return DEFAULTS }
}
export const saveAlertPrefs = (prefs: AlertPrefs) => setSetting('alerts', JSON.stringify(prefs))

/** Everyone who runs the site: ADMIN_EMAILS plus members promoted to admin in the dashboard. */
export async function adminRecipients() {
  const promoted = await prisma.user.findMany({ where: { role: 'admin', blockedAt: null }, select: { email: true } }).catch(() => [])
  return [...new Set([...adminEmails(), ...promoted.map((user) => user.email.toLowerCase())])]
}

export async function emailTeam(subject: string, body: string) {
  const to = await adminRecipients()
  if (!to.length) return { ok: false, error: 'No admin emails.' }
  return sendEmail({ to, subject, html: layout(subject, body, 'You get this because you are an Afterhours admin. Turn alerts off in Dashboard → Settings.') })
}

const p = (html: string) => `<p style="margin:0 0 14px">${html}</p>`
const box = (html: string) => `<div style="margin:0 0 18px;padding:14px 16px;background:#f7f7f5;border:1px solid #eeeeea;border-radius:12px;font-size:14px;line-height:1.55;white-space:pre-wrap">${html}</div>`

/** A problem with the site itself (not an outside feed). At most one email an hour, with a count of what else happened. */
export async function alertError(entry: { source: string; message: string; path?: string | null; detail?: string | null }) {
  if (entry.source === 'feed' || !(await getAlertPrefs()).errors) return
  if (!(await throttle('alert:error', 60))) return
  const since = new Date(Date.now() - 3_600_000)
  const others = await prisma.errorLog.count({ where: { createdAt: { gte: since }, resolved: false, NOT: { source: 'feed' } } })
  const where = { server: 'Server', api: 'Backend', client: 'A reader’s browser' }[entry.source] ?? entry.source
  await emailTeam(`⚠️ Something broke on Afterhours`, [
    p(`<b>${esc(where)}</b>${entry.path ? ` · <code>${esc(entry.path)}</code>` : ''}`),
    box(esc(entry.message)),
    entry.detail ? box(esc(entry.detail.slice(0, 1200))) : '',
    p(`${others > 1 ? `${num(others)} problems were logged in the last hour. ` : ''}You’ll get at most one of these emails an hour.`),
    button(absoluteUrl('/admin/errors'), 'Open Errors'),
  ].join(''))
}

export async function alertSuggestion(item: { category: string; message: string; name?: string | null; email?: string | null; country?: string | null; page?: string | null }) {
  if (!(await getAlertPrefs()).suggestions) return
  await emailTeam(`💡 New suggestion: ${item.message.slice(0, 60)}${item.message.length > 60 ? '…' : ''}`, [
    p(`<b>${esc(item.category === 'Content' ? 'Cover this' : item.category)}</b> from ${esc(item.name || 'Anonymous')}${item.country ? ` · ${flag(item.country)} ${esc(countryName(item.country))}` : ''}${item.page ? ` · on <code>${esc(item.page)}</code>` : ''}`),
    box(esc(item.message)),
    item.email ? p(`They left an email, so you can reply from the dashboard.`) : '',
    button(absoluteUrl('/admin/suggestions'), 'Open Suggestions'),
  ].join(''))
}

const change = (now: number, before: number) => {
  if (!before) return now ? '<span style="color:#1f8a4c">new</span>' : '—'
  const pct = Math.round(((now - before) / before) * 100)
  return `<span style="color:${pct >= 0 ? '#1f8a4c' : '#c92a52'}">${pct >= 0 ? '▲' : '▼'} ${Math.abs(pct)}%</span>`
}
const table = (rows: [string, string][], empty: string) => rows.length
  ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;font-size:14px">${rows.map(([a, b]) => `<tr><td style="padding:7px 0;border-bottom:1px solid #eeeeea">${a}</td><td align="right" style="padding:7px 0;border-bottom:1px solid #eeeeea;font-weight:700">${b}</td></tr>`).join('')}</table>`
  : p(`<span style="color:#686865">${empty}</span>`)
const h = (text: string) => `<h2 style="margin:22px 0 8px;font-size:16px">${text}</h2>`

/** The Monday email: last 7 days against the 7 before. */
export async function sendWeeklyReport() {
  const end = startOfLocalDay(0)
  const start = startOfLocalDay(7)
  const before = startOfLocalDay(14)
  const span = (from: Date, to: Date) => ({ createdAt: { gte: from, lt: to } })

  const [visitorsNow, visitorsBefore, viewsNow, viewsBefore, membersNow, membersBefore, stories, searches, countries, suggestions, errors, subscribers] = await Promise.all([
    prisma.pageView.findMany({ where: span(start, end), distinct: ['visitorId'], select: { visitorId: true } }).then((r) => r.length),
    prisma.pageView.findMany({ where: span(before, start), distinct: ['visitorId'], select: { visitorId: true } }).then((r) => r.length),
    prisma.pageView.count({ where: span(start, end) }),
    prisma.pageView.count({ where: span(before, start) }),
    prisma.user.count({ where: span(start, end) }),
    prisma.user.count({ where: span(before, start) }),
    prisma.pageView.groupBy({ by: ['path'], where: { ...span(start, end), path: { startsWith: '/stories/' } }, _count: { _all: true }, orderBy: { _count: { path: 'desc' } }, take: 5 }),
    prisma.searchQuery.groupBy({ by: ['normalized'], where: span(start, end), _count: { _all: true }, orderBy: { _count: { normalized: 'desc' } }, take: 5 }),
    prisma.pageView.groupBy({ by: ['country'], where: { ...span(start, end), country: { not: null } }, _count: { _all: true }, orderBy: { _count: { country: 'desc' } }, take: 5 }),
    prisma.suggestion.count({ where: span(start, end) }),
    prisma.errorLog.count({ where: { ...span(start, end), NOT: { source: 'feed' } } }),
    prisma.newsletterSubscriber.count().catch(() => 0),
  ])
  const titles = new Map((await prisma.pageView.findMany({ where: { path: { in: stories.map((s) => s.path) }, title: { not: null } }, distinct: ['path'], select: { path: true, title: true } })).map((r) => [r.path, r.title]))
  const label = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', timeZone: TIMEZONE })
  const period = `${label.format(start)} – ${label.format(new Date(end.getTime() - 1))}`

  const kpi = (name: string, now: number, prev: number) => `<td style="padding:12px;border:1px solid #eeeeea;border-radius:12px" width="33%"><div style="font-size:12px;color:#686865">${name}</div><div style="font-size:24px;font-weight:900;letter-spacing:-.03em">${num(now)}</div><div style="font-size:12px">${change(now, prev)} vs last week</div></td>`
  const body = [
    p(`Here’s how Afterhours did, <b>${period}</b>.`),
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="6" style="margin:0 0 10px"><tr>${kpi('Visitors', visitorsNow, visitorsBefore)}${kpi('Page views', viewsNow, viewsBefore)}${kpi('New members', membersNow, membersBefore)}</tr></table>`,
    h('Most-read stories'),
    table(stories.map((s) => [esc(titles.get(s.path) ?? s.path), num(s._count._all)]), 'No story views this week.'),
    h('Top searches'),
    table(searches.map((s) => [esc(s.normalized), num(s._count._all)]), 'Nobody searched this week.'),
    h('Where readers came from'),
    table(countries.map((c) => [`${flag(c.country)} ${esc(countryName(c.country))}`, num(c._count._all)]), 'No location data yet.'),
    h('Also'),
    table([['New suggestions', num(suggestions)], ['Problems with the site', num(errors)], ['Newsletter subscribers', num(subscribers)]], ''),
    button(absoluteUrl('/admin?range=7d'), 'Open the dashboard'),
  ].join('')
  return emailTeam(`📊 Your Afterhours week: ${num(visitorsNow)} visitors`, body)
}

/** Called by the daily cron: sends the report on Monday mornings (admin timezone), once. */
export async function maybeSendWeeklyReport() {
  const weekday = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: TIMEZONE }).format(new Date())
  if (weekday !== 'Mon' || !(await getAlertPrefs()).weekly) return false
  if (!(await throttle('weekly-report', 6 * 24 * 60))) return false
  return (await sendWeeklyReport()).ok
}
