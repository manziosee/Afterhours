import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowUpRight } from 'lucide-react'
import { HubHeading } from '@/components/live/blocks'
import { PreviewButton } from '@/components/music/preview-button'
import { JsonLd, PageShell } from '@/components/page-shell'
import { ShareBar } from '@/components/story/share-button'
import { artistHref, getArtist } from '@/lib/live/music'
import { absoluteUrl, site } from '@/lib/site'
import { idFromSlug } from '@/lib/slug'

type Props = { params: Promise<{ id: string }> }

export const revalidate = 21600

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const artist = await getArtist(idFromSlug(id))
  if (!artist) return {}
  const title = `${artist.name} — top songs, albums & previews`
  const description = `Listen to previews of ${artist.name}'s top songs${artist.songs[0] ? ` including “${artist.songs[0].title}”` : ''}, and explore their albums${artist.albums[0] ? ` — latest: ${artist.albums[0].title}` : ''}.`
  const href = artistHref(artist.id, artist.name)
  return { title, description, alternates: { canonical: href }, openGraph: { title: `${title} | ${site.name}`, description, url: href, images: artist.image ? [artist.image] : undefined } }
}

export default async function ArtistPage({ params }: Props) {
  const { id } = await params
  const artist = await getArtist(idFromSlug(id))
  if (!artist) notFound()
  const href = artistHref(artist.id, artist.name)
  return (
    <PageShell active="Music" crumbs={[{ name: 'Home', href: '/' }, { name: 'Music', href: '/category/music' }, { name: artist.name, href }]}>
      <section className="artist-hero">
        {artist.image && <img className="artist-cover" src={artist.image} alt="" width={320} height={320} />}
        <div>
          <span className="section-kicker">{(artist.genre ?? 'Music').toUpperCase()} · ARTIST</span>
          <h1>{artist.name}</h1>
          <p>{artist.songs.length} songs to preview · {artist.albums.length} releases</p>
          <div className="movie-actions">
            {artist.link && <a className="pill-button" href={artist.link} target="_blank" rel="noopener noreferrer">Listen on Apple Music <ArrowUpRight size={14} /></a>}
            <Link className="pill-button ghost" href="/charts">Charts around the world</Link>
          </div>
          <ShareBar url={absoluteUrl(href)} title={`${artist.name}: top songs & albums`} />
        </div>
      </section>

      {artist.songs.length > 0 && (
        <section className="hub section-wrap">
          <HubHeading kicker="TOP SONGS" title="Press" emphasis="play" note="30-second previews from Apple Music." />
          <ol className="song-list">
            {artist.songs.map((song, index) => (
              <li key={song.id}>
                <span className="chart-rank font-mono">{String(index + 1).padStart(2, '0')}</span>
                <PreviewButton src={song.preview} label={song.title} />
                <img src={song.artwork} alt="" width={48} height={48} loading="lazy" />
                <span className="chart-text"><strong>{song.title}</strong><span>{[song.album, song.year].filter(Boolean).join(' · ')}</span></span>
                {song.link && <a href={song.link} target="_blank" rel="noopener noreferrer" aria-label={`${song.title} on Apple Music`}><ArrowUpRight size={15} /></a>}
              </li>
            ))}
          </ol>
        </section>
      )}

      {artist.albums.length > 0 && (
        <section className="hub section-wrap">
          <HubHeading kicker="DISCOGRAPHY" title="The" emphasis="records" />
          <div className="album-grid">
            {artist.albums.map((album) => (
              <a key={album.id} href={album.link} target="_blank" rel="noopener noreferrer" className="album-card">
                <img src={album.artwork} alt="" loading="lazy" />
                <strong>{album.title}</strong>
                <small>{[album.year, album.tracks ? `${album.tracks} tracks` : ''].filter(Boolean).join(' · ')}</small>
              </a>
            ))}
          </div>
        </section>
      )}
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'MusicGroup', name: artist.name, genre: artist.genre, image: artist.image, url: absoluteUrl(href), track: artist.songs.slice(0, 5).map((song) => ({ '@type': 'MusicRecording', name: song.title, inAlbum: song.album })) }} />
    </PageShell>
  )
}
