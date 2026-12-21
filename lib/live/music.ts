import { fetchJson, getRss, mergeNews } from './fetch'

export type ChartItem = { id: string; rank: number; title: string; artist: string; artwork: string; link: string; genre?: string; release?: string }

type AppleResult = { id: string; name: string; artistName: string; artworkUrl100: string; url: string; releaseDate?: string; genres?: Array<{ name: string }> }

async function getAppleChart(kind: 'songs' | 'albums', limit: number): Promise<{ updated: string; items: ChartItem[] }> {
  const data = await fetchJson<{ feed?: { updated: string; results: AppleResult[] } }>(`https://rss.applemarketingtools.com/api/v2/us/music/most-played/${limit}/${kind}.json`, 3600)
  return {
    updated: data?.feed?.updated ?? '',
    items: (data?.feed?.results ?? []).map((result, index) => ({
      id: result.id,
      rank: index + 1,
      title: result.name,
      artist: result.artistName,
      artwork: result.artworkUrl100.replace('100x100bb', '400x400bb'),
      link: result.url,
      genre: result.genres?.find((genre) => genre.name !== 'Music')?.name,
      release: result.releaseDate,
    })),
  }
}

/** Apple Music "most played" charts for the US, refreshed daily by Apple. */
export const getTopSongs = (limit = 10) => getAppleChart('songs', limit)
export const getTopAlbums = (limit = 10) => getAppleChart('albums', limit)

export async function getMusicNews(limit = 9) {
  const lists = await Promise.all([
    getRss('https://www.billboard.com/c/music/music-news/feed/', 'Billboard'),
    getRss('https://pitchfork.com/rss/news/', 'Pitchfork'),
  ])
  return mergeNews(lists, limit)
}
