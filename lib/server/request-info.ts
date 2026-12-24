import { headers } from 'next/headers'

export type RequestInfo = {
  ip: string | null
  country: string | null
  city: string | null
  latitude: number | null
  longitude: number | null
  userAgent: string | null
  device: string
  browser: string
  os: string
  isBot: boolean
}

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|quora link|whatsapp\/|telegrambot|discordbot|headless|lighthouse|pagespeed|vercel|curl|wget|python-requests|axios|node-fetch|go-http|monitor|uptime/i

export function parseUserAgent(ua: string) {
  const device = /ipad|tablet|kindle|silk|playbook/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua)) ? 'Tablet'
    : /mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua) ? 'Mobile' : 'Desktop'
  const browser = /edg\//i.test(ua) ? 'Edge'
    : /opr\/|opera/i.test(ua) ? 'Opera'
    : /samsungbrowser/i.test(ua) ? 'Samsung Internet'
    : /firefox|fxios/i.test(ua) ? 'Firefox'
    : /chrome|crios/i.test(ua) ? 'Chrome'
    : /safari/i.test(ua) ? 'Safari' : 'Other'
  const os = /windows/i.test(ua) ? 'Windows'
    : /iphone|ipad|ipod/i.test(ua) ? 'iOS'
    : /android/i.test(ua) ? 'Android'
    : /mac os/i.test(ua) ? 'macOS'
    : /cros/i.test(ua) ? 'ChromeOS'
    : /linux/i.test(ua) ? 'Linux' : 'Other'
  return { device, browser, os }
}

const coordinate = (value: string | null, max: number) => {
  const n = value ? Number(value) : NaN
  return Number.isFinite(n) && Math.abs(n) <= max ? n : null
}

/** Who is asking: IP, Vercel's geo headers and a parsed user agent. */
export async function getRequestInfo(): Promise<RequestInfo> {
  const h = await headers()
  const userAgent = h.get('user-agent')
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip')
  const city = h.get('x-vercel-ip-city')
  let decodedCity: string | null = null
  try { decodedCity = city ? decodeURIComponent(city) : null } catch { decodedCity = city }
  return {
    ip: ip || null,
    country: h.get('x-vercel-ip-country') || null,
    city: decodedCity,
    latitude: coordinate(h.get('x-vercel-ip-latitude'), 90),
    longitude: coordinate(h.get('x-vercel-ip-longitude'), 180),
    userAgent: userAgent?.slice(0, 400) ?? null,
    ...parseUserAgent(userAgent ?? ''),
    isBot: !userAgent || BOT.test(userAgent),
  }
}
