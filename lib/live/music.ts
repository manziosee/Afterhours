import { fetchJson, getRss, mergeNews } from './fetch'
import { slugify } from '../slug'

export type ChartItem = { id: string; rank: number; title: string; artist: string; artwork: string; link: string; genre?: string; release?: string; artistId?: string; preview?: string; href?: string }

type AppleResult = { id: string; name: string; artistName: string; artistId?: string; artworkUrl100: string; url: string; releaseDate?: string; genres?: Array<{ name: string }> }
type LookupTrack = { trackId?: number; collectionId?: number; previewUrl?: string }

export const artistHref = (id: string, name: string) => `/music/artist/${id}-${slugify(name)}`

/** Countries with an Apple Music chart, for the "Charts around the world" pages. */
export const CHART_COUNTRIES = {
  us: { name: 'United States', flag: '🇺🇸' },
  rw: { name: 'Rwanda', flag: '🇷🇼' },
  ke: { name: 'Kenya', flag: '🇰🇪' },
  ug: { name: 'Uganda', flag: '🇺🇬' },
  tz: { name: 'Tanzania', flag: '🇹🇿' },
  ng: { name: 'Nigeria', flag: '🇳🇬' },
  gh: { name: 'Ghana', flag: '🇬🇭' },
  za: { name: 'South Africa', flag: '🇿🇦' },
  gb: { name: 'United Kingdom', flag: '🇬🇧' },
  fr: { name: 'France', flag: '🇫🇷' },
  de: { name: 'Germany', flag: '🇩🇪' },
} as const
export type ChartCountry = keyof typeof CHART_COUNTRIES
/** Flag images render everywhere (Windows has no flag emoji). */
export const flagUrl = (code: string) => `https://flagcdn.com/w40/${code}.png`
export const isChartCountry = (value: string): value is ChartCountry => value in CHART_COUNTRIES

/** 30-second previews come from the iTunes lookup API (batch of up to ~100 ids). */
async function previewsFor(ids: string[], country: string) {
  if (!ids.length) return new Map<string, string>()
  const data = await fetchJson<{ results?: LookupTrack[] }>(`https://itunes.apple.com/lookup?id=${ids.join(',')}&country=${country}`, 21600)
  return new Map((data?.results ?? []).filter((track) => track.trackId && track.previewUrl).map((track) => [String(track.trackId), track.previewUrl!]))
}

async function getAppleChart(kind: 'songs' | 'albums', limit: number, country: ChartCountry = 'us'): Promise<{ updated: string; items: ChartItem[] }> {
  const data = await fetchJson<{ feed?: { updated: string; results: AppleResult[] } }>(`https://rss.marketingtools.apple.com/api/v2/${country}/music/most-played/${limit}/${kind}.json`, 3600)
  const results = data?.feed?.results ?? []
  const previews = kind === 'songs' ? await previewsFor(results.map((result) => result.id), country) : new Map<string, string>()
  return {
    updated: data?.feed?.updated ?? '',
    items: results.map((result, index) => ({
      id: result.id,
      rank: index + 1,
      title: result.name,
      artist: result.artistName,
      artwork: result.artworkUrl100.replace('100x100bb', '400x400bb'),
      link: result.url,
      genre: result.genres?.find((genre) => genre.name !== 'Music')?.name,
      release: result.releaseDate,
      artistId: result.artistId,
      preview: previews.get(result.id),
      href: result.artistId ? artistHref(result.artistId, result.artistName) : undefined,
    })),
  }
}

/** Apple Music "most played" charts, refreshed daily by Apple. */
export const getTopSongs = (limit = 10, country: ChartCountry = 'us') => getAppleChart('songs', limit, country)
export const getTopAlbums = (limit = 10, country: ChartCountry = 'us') => getAppleChart('albums', limit, country)

export async function getMusicNews(limit = 9) {
  const lists = await Promise.all([
    getRss('https://www.billboard.com/c/music/music-news/feed/', 'Billboard'),
    getRss('https://pitchfork.com/rss/news/', 'Pitchfork'),
  ])
  return mergeNews(lists, limit)
}

type ArtistLookup = {
  wrapperType: 'artist' | 'track' | 'collection'
  artistId: number
  artistName: string
  primaryGenreName?: string
  artistLinkUrl?: string
  trackId?: number
  trackName?: string
  collectionId?: number
  collectionName?: string
  artworkUrl100?: string
  previewUrl?: string
  releaseDate?: string
  trackViewUrl?: string
  collectionViewUrl?: string
  trackCount?: number
  collectionType?: string
}

export type ArtistPage = {
  id: string
  name: string
  genre?: string
  link?: string
  image?: string
  songs: Array<{ id: string; title: string; album?: string; artwork: string; preview?: string; link?: string; year?: string }>
  albums: Array<{ id: string; title: string; artwork: string; year?: string; tracks?: number; link?: string }>
}

/** An artist page from the iTunes API: top songs with previews, plus their albums. */
export async function getArtist(id: string): Promise<ArtistPage | null> {
  if (!/^\d+$/.test(id)) return null
  const [songs, albums] = await Promise.all([
    fetchJson<{ results?: ArtistLookup[] }>(`https://itunes.apple.com/lookup?id=${id}&entity=song&limit=15&country=us`, 21600),
    fetchJson<{ results?: ArtistLookup[] }>(`https://itunes.apple.com/lookup?id=${id}&entity=album&limit=16&country=us`, 21600),
  ])
  const artist = songs?.results?.find((result) => result.wrapperType === 'artist') ?? albums?.results?.find((result) => result.wrapperType === 'artist')
  if (!artist) return null
  const art = (url?: string, size = 600) => (url ?? '').replace(/\d+x\d+bb/, `${size}x${size}bb`)
  const seenSongs = new Set<string>()
  const songList = (songs?.results ?? [])
    .filter((result) => result.wrapperType === 'track' && result.trackName)
    .filter((result) => !seenSongs.has(result.trackName!.toLowerCase()) && seenSongs.add(result.trackName!.toLowerCase()))
    .slice(0, 12)
    .map((track) => ({ id: String(track.trackId), title: track.trackName!, album: track.collectionName, artwork: art(track.artworkUrl100, 200), preview: track.previewUrl, link: track.trackViewUrl, year: track.releaseDate?.slice(0, 4) }))
  const seenAlbums = new Set<string>()
  const albumList = (albums?.results ?? [])
    .filter((result) => result.wrapperType === 'collection' && result.collectionName)
    .filter((result) => !seenAlbums.has(result.collectionName!.toLowerCase()) && seenAlbums.add(result.collectionName!.toLowerCase()))
    .sort((a, b) => (b.releaseDate ?? '').localeCompare(a.releaseDate ?? ''))
    .slice(0, 12)
    .map((album) => ({ id: String(album.collectionId), title: album.collectionName!, artwork: art(album.artworkUrl100, 400), year: album.releaseDate?.slice(0, 4), tracks: album.trackCount, link: album.collectionViewUrl }))
  return {
    id,
    name: artist.artistName,
    genre: artist.primaryGenreName,
    link: artist.artistLinkUrl,
    image: albumList[0]?.artwork ?? songList[0]?.artwork.replace('200x200bb', '600x600bb'),
    songs: songList,
    albums: albumList,
  }
}
