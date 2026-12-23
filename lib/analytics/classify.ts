import { CATEGORIES, categoryFromSlug } from '@/lib/site'

export const SECTIONS = [...CATEGORIES, 'Home', 'Search', 'Play', 'Other'] as const

/** Which part of the site a path belongs to. Stories pass their own category. */
export function sectionForPath(path: string, articleSection?: string | null): string {
  if (articleSection && (CATEGORIES as readonly string[]).includes(articleSection)) return articleSection
  const [first = '', second = ''] = path.split('?')[0].split('/').filter(Boolean)
  if (!first) return 'Home'
  if (first === 'category') return categoryFromSlug(second) ?? 'Other'
  if (first === 'sport') return 'Sport'
  if (first === 'movies' || first === 'box-office') return 'Movies'
  if (first === 'music' || first === 'charts') return 'Music'
  if (first === 'money') return 'Money'
  if (first === 'search' || first === 'topic') return 'Search'
  if (first === 'play') return 'Play'
  return 'Other'
}

const SEARCH_ENGINES = /(^|\.)(google|bing|duckduckgo|yahoo|yandex|baidu|ecosia|brave|qwant|startpage|naver)\./i
const SOCIAL: Array<[RegExp, string]> = [
  [/whatsapp|wa\.me|com\.whatsapp/i, 'WhatsApp'],
  [/facebook|fb\.com|fb\.me|com\.facebook/i, 'Facebook'],
  [/(^|\.)t\.co$|twitter|(^|\.)x\.com$/i, 'X'],
  [/instagram/i, 'Instagram'],
  [/linkedin|lnkd\.in/i, 'LinkedIn'],
  [/reddit/i, 'Reddit'],
  [/telegram|(^|\.)t\.me$/i, 'Telegram'],
  [/tiktok/i, 'TikTok'],
  [/youtube|youtu\.be/i, 'YouTube'],
  [/pinterest/i, 'Pinterest'],
  [/threads\.net/i, 'Threads'],
  [/snapchat/i, 'Snapchat'],
  [/discord/i, 'Discord'],
]

export function socialNetwork(host: string | null | undefined) {
  if (!host) return null
  return SOCIAL.find(([pattern]) => pattern.test(host))?.[1] ?? null
}

/** Where a visit came from: Direct, Internal, Search, Social, Shared link, Campaign or Other sites. */
export function channelFor(referrerHost: string | null, ownHost: string, utmSource?: string | null) {
  if (utmSource === 'share') return 'Shared link'
  if (utmSource) return 'Campaign'
  if (!referrerHost) return 'Direct'
  if (referrerHost === ownHost) return 'Internal'
  if (socialNetwork(referrerHost)) return 'Social'
  if (SEARCH_ENGINES.test(referrerHost)) return 'Search'
  return 'Other sites'
}

export function hostOf(url: string | null | undefined) {
  if (!url) return null
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'android-app:') return parsed.hostname
    return parsed.hostname.replace(/^www\./, '') || null
  } catch {
    return null
  }
}

/** Section for a publisher feed, from its address and name. */
export function sectionForFeed(url: string, source: string) {
  const text = `${url} ${source}`.toLowerCase()
  if (/artnews|artnewspaper|artanddesign|dezeen/.test(text)) return 'Art'
  if (/cnbc|marketwatch|dowjones|business|decrypt|crypto|cointelegraph|coindesk/.test(text)) return 'Money'
  if (/billboard|pitchfork|music/.test(text)) return 'Music'
  if (/\/tv\/|variety tv|tv-news/.test(text)) return 'Entertainment'
  if (/variety|hollywood|film|movie/.test(text)) return 'Movies'
  if (/culture|npr/.test(text)) return 'Culture'
  if (/espn|sport|news\.google|cricket|rugby|golf/.test(text)) return 'Sport'
  return 'Other'
}
