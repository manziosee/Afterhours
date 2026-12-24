import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { marked } from 'marked'
import { absoluteUrl } from '@/lib/site'
import { getSetting, setSetting } from './settings'
import { escapeHtml, layout } from './email'

/** A per-site secret for unsubscribe links, created on first use and kept in the database. */
async function secret() {
  const existing = process.env.CRON_SECRET || (await getSetting('newsletter_secret'))
  if (existing) return existing
  const created = randomBytes(32).toString('hex')
  await setSetting('newsletter_secret', created)
  return created
}

export async function unsubscribeLink(email: string) {
  const token = createHmac('sha256', await secret()).update(email.toLowerCase()).digest('base64url').slice(0, 32)
  return absoluteUrl(`/unsubscribe?e=${encodeURIComponent(email)}&t=${token}`)
}

export async function checkUnsubscribe(email: string, token: string) {
  const expected = createHmac('sha256', await secret()).update(email.toLowerCase()).digest('base64url').slice(0, 32)
  return token.length === expected.length && timingSafeEqual(Buffer.from(token), Buffer.from(expected))
}

/** Markdown → email-safe HTML (images full width, links in brand colour). */
export function issueHtml(body: string) {
  return (marked.parse(body, { async: false }) as string)
    .replace(/<img /g, '<img style="max-width:100%;height:auto;border-radius:10px" ')
    .replace(/<a /g, '<a style="color:#5b3fd9" ')
    .replace(/<h2>/g, '<h2 style="font-size:20px;margin:26px 0 8px">')
    .replace(/<blockquote>/g, '<blockquote style="margin:16px 0;padding:4px 16px;border-left:3px solid #7b5cff;color:#444">')
}

export async function renderIssue(issue: { subject: string; preheader?: string | null; body: string }, email: string) {
  const unsubscribe = await unsubscribeLink(email)
  const preheader = issue.preheader ? `<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(issue.preheader)}</div>` : ''
  const html = layout(issue.subject, `${preheader}${issueHtml(issue.body)}`, `You get this because you joined the Afterhours weekly edit. <a href="${unsubscribe}" style="color:#686865">Unsubscribe</a> in one click.`)
  const text = `${issue.body}\n\n—\nUnsubscribe: ${unsubscribe}`
  // Mail apps' one-click "Unsubscribe" button POSTs to the API route; people clicking the footer link see a page.
  const oneClick = unsubscribe.replace('/unsubscribe?', '/api/unsubscribe?')
  return { html, text, headers: { 'List-Unsubscribe': `<${oneClick}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }
}
