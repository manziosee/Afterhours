export const CATEGORIES = ['Movies', 'Music', 'Sport', 'Entertainment', 'Art', 'Culture', 'Money'] as const
export type Category = (typeof CATEGORIES)[number]

function resolveSiteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL
  if (explicit) return explicit.replace(/\/$/, '')
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  if (vercel) return `https://${vercel}`
  return 'http://localhost:3000'
}

export const site = {
  name: 'Afterhours',
  url: resolveSiteUrl(),
  tagline: 'Independent Culture Journal',
  description:
    'Live scores, trending movies, today’s music charts, daily art and independent stories — your guide to movies, music, sport, entertainment and art.',
  keywords: [
    'live scores', 'football scores', 'NFL scores', 'NBA scores', 'NHL scores', 'transfer news', 'upcoming movies', 'trending movies', 'top songs', 'music charts', 'art news', 'culture magazine', 'movies to watch', 'music recommendations', 'sport culture', 'entertainment guide',
    'stock market today', 'bitcoin price', 'crypto prices', 'exchange rates', 'dollar to rwf', 'gold price', 'cricket scores', 'golf leaderboard', 'weekend ideas', 'what to watch tonight', 'playlists', 'film essays', 'art and culture',
  ],
}

export const categoryMeta: Record<Category, { slug: string; blurb: string; accent: string; headline: [string, string] }> = {
  Movies: { slug: 'movies', blurb: 'Trending films, upcoming releases and the latest movie news — plus the films worth leaving the house for.', accent: '#e4572e', headline: ['Lights down,', 'eyes up.'] },
  Music: { slug: 'music', blurb: 'Today’s most-played songs and albums, music news, and how to find your next favorite sound.', accent: '#7b5cff', headline: ['Turn it', 'up.'] },
  Sport: { slug: 'sport', blurb: 'Live scores from football, the NFL, NBA and NHL, plus golf, tennis, F1, UFC, cricket, rugby, volleyball, field hockey and table tennis from around the world, the transfer market and full league tables.', accent: '#1f9d55', headline: ['Game', 'on.'] },
  Entertainment: { slug: 'entertainment', blurb: 'TV, streaming and showbiz news, live shows, games and festivals — every excuse for a great night out, or in.', accent: '#f2a900', headline: ['Make a night', 'of it.'] },
  Art: { slug: 'art', blurb: 'A new gallery of masterpieces every day, sculpture and prints from the collection, the picture of the day, artists born today, plus art and design news.', accent: '#0aa4c2', headline: ['A room for', 'looking.'] },
  Money: { slug: 'money', blurb: 'How the markets are moving today — stocks, crypto, gold and oil, live exchange rates for African and world currencies, and the business news behind the numbers.', accent: '#2f6fed', headline: ['Follow the', 'money.'] },
  Culture: { slug: 'culture', blurb: 'What the world is searching, reading and playing right now — trending topics, bestselling books, history on this day and culture news.', accent: '#d6336c', headline: ['Stay', 'curious.'] },
}

export function categoryFromSlug(slug: string): Category | undefined {
  return CATEGORIES.find((category) => categoryMeta[category].slug === slug)
}

export function categoryHref(category: Category) {
  return `/category/${categoryMeta[category].slug}`
}

export function absoluteUrl(path = '/') {
  return `${site.url}${path.startsWith('/') ? path : `/${path}`}`
}
