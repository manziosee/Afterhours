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

export type Chart = { updated: string; items: ChartItem[]; source?: string }

async function getAppleChart(kind: 'songs' | 'albums', limit: number, country: ChartCountry): Promise<Chart> {
  const data = await fetchJson<{ feed?: { updated: string; results: AppleResult[] } }>(`https://rss.marketingtools.apple.com/api/v2/${country}/music/most-played/${limit}/${kind}.json`, 3600)
  const results = data?.feed?.results ?? []
  if (!results.length) return { updated: '', items: [] }
  const previews = kind === 'songs' ? await previewsFor(results.map((result) => result.id), country) : new Map<string, string>()
  return {
    updated: data?.feed?.updated ?? '',
    source: 'Apple Music',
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

type Label = { label: string; attributes?: Record<string, string> }
type ItunesEntry = {
  'im:name': Label; 'im:artist': Label; 'im:image': Label[]; 'im:releaseDate'?: Label; category?: Label; id: Label
  link: { attributes: Record<string, string> } | Array<{ attributes: Record<string, string> }>
}

/** Backup 1: the older iTunes Store chart feed — a separate Apple service, same countries except Rwanda and Tanzania. */
async function getItunesStoreChart(kind: 'songs' | 'albums', limit: number, country: ChartCountry): Promise<Chart> {
  const data = await fetchJson<{ feed?: { updated?: Label; entry?: ItunesEntry | ItunesEntry[] } }>(`https://itunes.apple.com/${country}/rss/${kind === 'songs' ? 'topsongs' : 'topalbums'}/limit=${limit}/json`, 3600)
  const raw = data?.feed?.entry
  const entries = Array.isArray(raw) ? raw : raw ? [raw] : []
  if (!entries.length) return { updated: '', items: [] }
  return {
    updated: data?.feed?.updated?.label ?? '',
    source: 'iTunes',
    items: entries.map((entry, index) => {
      const links = Array.isArray(entry.link) ? entry.link : [entry.link]
      const artistId = entry['im:artist'].attributes?.href?.match(/\/(\d+)(\?|$)/)?.[1]
      const id = entry.id.attributes?.['im:id'] ?? String(index)
      return {
        id,
        rank: index + 1,
        title: entry['im:name'].label,
        artist: entry['im:artist'].label,
        artwork: (entry['im:image'].at(-1)?.label ?? '').replace(/\d+x\d+bb/, '400x400bb'),
        link: links.find((link) => link.attributes.rel === 'alternate')?.attributes.href ?? entry.id.label,
        genre: entry.category?.attributes?.label,
        release: entry['im:releaseDate']?.label,
        artistId,
        preview: links.find((link) => link.attributes.rel === 'enclosure')?.attributes.href,
        href: artistId ? artistHref(artistId, entry['im:artist'].label) : undefined,
      }
    }),
  }
}

/** Backup 2: Deezer's official "Top <country>" chart playlists (with 30-second previews). */
const DEEZER_CHARTS: Partial<Record<ChartCountry, { id: number; name: string }>> = {
  us: { id: 1313621735, name: 'Top USA' },
  ke: { id: 1362509215, name: 'Top Kenya' },
  ng: { id: 1362516565, name: 'Top Nigeria' },
  za: { id: 1362528775, name: 'Top South Africa' },
  gb: { id: 1111142221, name: 'Top UK' },
  fr: { id: 1109890291, name: 'Top France' },
  de: { id: 1111143121, name: 'Top Germany' },
}
type DeezerTrack = { id: number; title: string; link: string; preview?: string; artist: { name: string }; album: { title: string; cover_big?: string; cover_xl?: string } }

async function getDeezerChart(limit: number, country: ChartCountry): Promise<Chart> {
  const chart = DEEZER_CHARTS[country]
  // Countries without their own Deezer chart (Rwanda, Uganda, Tanzania, Ghana) get the worldwide one, and say so.
  const id = chart?.id ?? 3155776842
  const data = await fetchJson<{ data?: DeezerTrack[] }>(`https://api.deezer.com/playlist/${id}/tracks?limit=${limit}`, 1800)
  const tracks = data?.data ?? []
  return {
    updated: tracks.length ? new Date().toISOString() : '',
    source: chart ? `Deezer · ${chart.name}` : 'Deezer · Top Worldwide',
    items: tracks.map((track, index) => ({
      id: `dz${track.id}`,
      rank: index + 1,
      title: track.title,
      artist: track.artist.name,
      artwork: track.album.cover_big ?? track.album.cover_xl ?? '',
      link: track.link,
      preview: track.preview || undefined,
    })),
  }
}

/** Try each source in turn so a chart never sits empty because one service is down. */
async function getChart(kind: 'songs' | 'albums', limit: number, country: ChartCountry): Promise<Chart> {
  const apple = await getAppleChart(kind, limit, country)
  if (apple.items.length) return apple
  const itunes = await getItunesStoreChart(kind, limit, country)
  if (itunes.items.length) return itunes
  return kind === 'songs' ? getDeezerChart(limit, country) : { updated: '', items: [] }
}

/** Most-played charts: Apple Music first, then the iTunes Store, then Deezer. */
export const getTopSongs = (limit = 10, country: ChartCountry = 'us') => getChart('songs', limit, country)
export const getTopAlbums = (limit = 10, country: ChartCountry = 'us') => getChart('albums', limit, country)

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
