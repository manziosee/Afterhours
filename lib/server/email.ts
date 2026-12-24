import { site } from '@/lib/site'
import { logError } from './log'

/**
 * Email through Resend (https://resend.com). Set RESEND_API_KEY, and EMAIL_FROM once your domain is verified,
 * e.g. "Afterhours <hello@yourdomain.com>". Without a verified domain Resend only delivers to your own address.
 */
/** The key as pasted into Vercel, forgiving stray spaces, quotes or a "Bearer " prefix. */
export const resendKey = () => (process.env.RESEND_API_KEY ?? '').trim().replace(/^["']|["']$/g, '').replace(/^Bearer\s+/i, '').trim()
export const emailEnabled = () => Boolean(resendKey())
/** For the status page: never the key itself, only whether it looks like a Resend key. */
export const emailKeyStatus = () => (!resendKey() ? 'missing' : /^re_[A-Za-z0-9_]{20,}$/.test(resendKey()) ? 'set' : 'looks-wrong')
const FROM = () => (process.env.EMAIL_FROM ?? '').trim().replace(/^["']|["']$/g, '') || 'Afterhours <onboarding@resend.dev>'

export type Email = { to: string | string[]; subject: string; html: string; text?: string; replyTo?: string; headers?: Record<string, string> }

export async function sendEmail(email: Email): Promise<{ ok: boolean; error?: string }> {
  if (!emailEnabled()) return { ok: false, error: 'Email is not set up yet: add RESEND_API_KEY in Vercel.' }
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM(), to: email.to, subject: email.subject, html: email.html, text: email.text, reply_to: email.replyTo, headers: email.headers }),
      signal: AbortSignal.timeout(15_000),
    })
    if (!response.ok) {
      const detail = await response.text().catch(() => '')
      logError({ source: 'api', message: `Email could not be sent (HTTP ${response.status})`, detail: detail.slice(0, 1000), path: 'resend' })
      if (response.status === 401 || response.status === 403 && /api key/i.test(detail)) return { ok: false, error: 'Resend says the API key is invalid. In Resend → API Keys, create a new key, paste it into RESEND_API_KEY in Vercel (nothing else: no quotes or spaces), then redeploy.' }
      if (response.status === 403) return { ok: false, error: `Resend refused the sender or recipient. Until you verify a domain, Resend only delivers to your own Resend login email, from onboarding@resend.dev. (${detail.slice(0, 160)})` }
      return { ok: false, error: `The email service refused it (HTTP ${response.status}). ${detail.slice(0, 200)}` }
    }
    return { ok: true }
  } catch (error) {
    logError({ source: 'api', message: `Email could not be sent: ${(error as Error).message}`, path: 'resend' })
    return { ok: false, error: 'The email service did not answer. Try again.' }
  }
}

/** Up to 100 emails per request. Returns how many were accepted. */
export async function sendBatch(emails: Email[]) {
  let sent = 0
  let failed = 0
  for (let index = 0; index < emails.length; index += 100) {
    const chunk = emails.slice(index, index + 100)
    try {
      const response = await fetch('https://api.resend.com/emails/batch', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendKey()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(chunk.map((email) => ({ from: FROM(), to: email.to, subject: email.subject, html: email.html, text: email.text, headers: email.headers }))),
        signal: AbortSignal.timeout(30_000),
      })
      if (response.ok) sent += chunk.length
      else {
        failed += chunk.length
        logError({ source: 'api', message: `Newsletter batch refused (HTTP ${response.status})`, detail: (await response.text().catch(() => '')).slice(0, 1000), path: 'resend' })
      }
    } catch (error) {
      failed += chunk.length
      logError({ source: 'api', message: `Newsletter batch failed: ${(error as Error).message}`, path: 'resend' })
    }
  }
  return { sent, failed }
}

const escape = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
export { escape as escapeHtml }

/** The branded wrapper every Afterhours email uses. */
export function layout(title: string, body: string, footer = '') {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(title)}</title></head>
<body style="margin:0;background:#f7f7f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#171716">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f7f5;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #e7e7e3;border-radius:16px">
<tr><td style="padding:22px 28px;border-bottom:1px solid #eeeeea"><a href="${site.url}" style="color:#171716;text-decoration:none;font-weight:900;letter-spacing:-.04em;font-size:20px">AFTERHOURS<span style="color:#7b5cff">.</span></a></td></tr>
<tr><td style="padding:26px 28px;font-size:16px;line-height:1.6">${body}</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #eeeeea;font-size:12px;color:#686865;line-height:1.5">${footer || `You're receiving this from <a href="${site.url}" style="color:#686865">${site.url.replace(/^https?:\/\//, '')}</a>.`}</td></tr>
</table></td></tr></table></body></html>`
}

export const button = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;background:#171716;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:40px;font-size:15px">${escape(label)}</a>`
