import { fetchJson, getRss, mergeNews } from './fetch'

export type Artwork = { id: string; title: string; artist: string; date: string; image: string; link: string; type?: string; museum: string }

type ClevelandArtwork = {
  id: number
  title: string
  creation_date?: string
  type?: string
  url: string
  creators?: Array<{ description: string }>
  images?: { web?: { url: string; width?: string | number; height?: string | number } }
}

/** Small deterministic PRNG so every visitor sees the same gallery on a given day. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

/**
 * Highlighted, open-access (CC0) paintings from the Cleveland Museum of Art. The gallery is reshuffled
 * every day — one work per artist — so it is fresh each visit without anyone curating it by hand.
 */
export async function getDailyArtworks(limit = 8, now = new Date(), type = 'Painting'): Promise<Artwork[]> {
  const data = await fetchJson<{ data?: ClevelandArtwork[] }>(`https://openaccess-api.clevelandart.org/api/artworks/?cc0=1&has_image=1&highlight=1&type=${encodeURIComponent(type)}&limit=100`, 86400)
  const pool = (data?.data ?? []).filter((art) => {
    const web = art.images?.web
    if (!web?.url) return false
    const ratio = Number(web.width) / Number(web.height)
    return !ratio || (ratio < 2.2 && ratio > 0.3)
  })
  const random = seeded(Math.floor(now.getTime() / 86_400_000) + type.length * 7919)
  const shuffled = pool.map((art) => ({ art, key: random() })).sort((a, b) => a.key - b.key).map(({ art }) => art)
  const artists = new Set<string>()
  const picked: Artwork[] = []
  for (const art of shuffled) {
    const artist = art.creators?.[0]?.description?.replace(/\s*\(.*$/, '') || 'Unknown artist'
    if (artist !== 'Unknown artist' && artists.has(artist)) continue
    artists.add(artist)
    picked.push({ id: String(art.id), title: art.title, artist, date: art.creation_date ?? '', image: art.images!.web!.url, link: art.url, type: art.type, museum: 'Cleveland Museum of Art' })
    if (picked.length === limit) break
  }
  return picked
}

export async function getArtNews(limit = 9) {
  const lists = await Promise.all([
    getRss('https://www.artnews.com/c/art-news/news/feed/', 'ARTnews'),
    getRss('https://www.theartnewspaper.com/rss.xml', 'The Art Newspaper'),
    getRss('https://www.theguardian.com/artanddesign/rss', 'The Guardian'),
  ])
  return mergeNews(lists, limit)
}

export const COLLECTIONS = [
  { key: 'sculpture', label: 'Sculpture', type: 'Sculpture' },
  { key: 'drawing', label: 'Drawings', type: 'Drawing' },
  { key: 'ceramic', label: 'Ceramics', type: 'Ceramic' },
  { key: 'print', label: 'Prints', type: 'Print' },
] as const

/** Highlights from four more departments of the museum, each reshuffled daily. */
export async function getCollections(now = new Date()) {
  const sets = await Promise.all(COLLECTIONS.map(async (collection) => ({ ...collection, works: await getDailyArtworks(6, now, collection.type) })))
  return sets.filter((set) => set.works.length)
}

export async function getDesignNews(limit = 6) {
  return mergeNews([await getRss('https://www.dezeen.com/feed/', 'Dezeen', 20)], limit)
}
