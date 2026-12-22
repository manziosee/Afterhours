import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowUpRight, Clock, Star } from 'lucide-react'
import { HubHeading, PosterRail } from '@/components/live/blocks'
import { JsonLd, PageShell } from '@/components/page-shell'
import { ShareBar } from '@/components/story/share-button'
import { getMovie, movieHref } from '@/lib/live/movie-detail'
import { getTrendingMovies } from '@/lib/live/movies'
import { absoluteUrl, site } from '@/lib/site'
import { idFromSlug } from '@/lib/slug'

type Props = { params: Promise<{ id: string }> }

export const revalidate = 21600

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const movie = await getMovie(idFromSlug(id))
  if (!movie) return {}
  const title = `${movie.title}${movie.year ? ` (${movie.year})` : ''} — trailer, cast & where to watch`
  const description = (movie.description ?? `${movie.title}: trailer, synopsis and where to watch.`).slice(0, 180)
  const href = movieHref(movie.id, movie.title)
  return { title, description, alternates: { canonical: href }, openGraph: { type: 'video.movie', title: `${title} | ${site.name}`, description, url: href, images: [movie.backdrop ?? movie.poster] } }
}

function ProviderRow({ label, providers }: { label: string; providers: Array<{ name: string; logo: string }> }) {
  if (!providers.length) return null
  return (
    <div className="provider-row">
      <span>{label}</span>
      <div>{providers.map((provider) => <img key={provider.name} src={provider.logo} alt={provider.name} title={provider.name} width={44} height={44} loading="lazy" />)}</div>
    </div>
  )
}

export default async function MoviePage({ params }: Props) {
  const { id } = await params
  const movie = await getMovie(idFromSlug(id))
  if (!movie) notFound()
  const trending = (await getTrendingMovies(14)).filter((other) => other.id !== movie.id).slice(0, 10)
  const href = movieHref(movie.id, movie.title)
  const hasWatch = movie.watch && (movie.watch.stream.length || movie.watch.rent.length || movie.watch.buy.length)

  return (
    <PageShell active="Movies" crumbs={[{ name: 'Home', href: '/' }, { name: 'Movies', href: '/category/movies' }, { name: movie.title, href }]}>
      <section className="movie-hero" style={movie.backdrop ? { backgroundImage: `linear-gradient(90deg, rgba(10,10,12,.96) 30%, rgba(10,10,12,.6)), url(${movie.backdrop})` } : undefined}>
        <img className="movie-poster" src={movie.poster} alt={`${movie.title} poster`} width={300} height={450} />
        <div className="movie-info">
          <span className="section-kicker">{[movie.genre, movie.year].filter(Boolean).join(' · ').toUpperCase()}</span>
          <h1>{movie.title}</h1>
          <div className="movie-facts">
            {movie.rating && <span className="rating-pill">{movie.rating}</span>}
            {movie.runtime && <span><Clock size={14} />{movie.runtime}</span>}
            {movie.score && <span><Star size={14} />{movie.score}/10</span>}
            {movie.director && <span>Directed by <b>{movie.director}</b></span>}
          </div>
          {movie.description && <p className="movie-synopsis">{movie.description}</p>}
          <div className="movie-actions">
            {movie.itunes && <a className="pill-button" href={movie.itunes} target="_blank" rel="noopener noreferrer">{movie.buy || movie.rent ? `Watch on Apple TV${movie.rent ? ` · rent ${movie.rent}` : ''}${movie.buy ? ` · buy ${movie.buy}` : ''}` : 'View on Apple TV'} <ArrowUpRight size={14} /></a>}
          </div>
          <ShareBar url={absoluteUrl(href)} title={`${movie.title} — trailer & where to watch`} />
        </div>
      </section>

      {(movie.youtube || movie.trailer) && (
        <section className="hub section-wrap">
          <HubHeading kicker="OFFICIAL TRAILER" title="Press" emphasis="play" />
          <div className="trailer-frame">
            {movie.youtube
              ? <iframe src={`https://www.youtube-nocookie.com/embed/${movie.youtube}?rel=0`} title={`${movie.title} trailer`} allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowFullScreen loading="lazy" />
              : <video src={movie.trailer} controls preload="none" poster={movie.backdrop ?? movie.poster} playsInline />}
          </div>
        </section>
      )}

      <section className="hub section-wrap">
        <HubHeading kicker="WHERE TO WATCH" title="Watch it" emphasis="tonight" note="Streaming, rental and purchase options in the US." />
        {hasWatch && movie.watch ? (
          <div className="data-card watch-card">
            <ProviderRow label="Stream" providers={movie.watch.stream} />
            <ProviderRow label="Rent" providers={movie.watch.rent} />
            <ProviderRow label="Buy" providers={movie.watch.buy} />
            <p className="data-credit">Availability by JustWatch via TMDB{movie.watch.link && <> · <a href={movie.watch.link} target="_blank" rel="noopener noreferrer">all options</a></>}</p>
          </div>
        ) : (
          <div className="data-card watch-card">
            <div className="provider-row"><span>Apple TV</span><div><a href={movie.itunes} target="_blank" rel="noopener noreferrer" className="pill-button">{movie.rent ? `Rent ${movie.rent}` : 'Rent or buy'}{movie.buy ? ` · Buy ${movie.buy}` : ''} <ArrowUpRight size={14} /></a></div></div>
            <p className="data-credit">Prices from the US iTunes Store.</p>
          </div>
        )}
      </section>

      {movie.cast.length > 0 && (
        <section className="hub section-wrap">
          <HubHeading kicker="CAST" title="Starring" emphasis="tonight" />
          <div className="cast-rail">
            {movie.cast.map((person) => (
              <div key={person.name} className="cast-card">
                {person.photo ? <img src={person.photo} alt="" width={120} height={180} loading="lazy" /> : <span className="cast-dot" />}
                <strong>{person.name}</strong>
                {person.character && <small>{person.character}</small>}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="hub section-wrap">
        <HubHeading kicker="ALSO TRENDING" title="More to" emphasis="watch" />
        <PosterRail movies={trending} label={(_, index) => `#${index + 1}`} />
        <p className="more-row"><Link href="/box-office" className="pill-button">See the box office <ArrowUpRight size={14} /></Link> <Link href="/play" className="pill-button ghost">Play Poster Reveal <ArrowUpRight size={14} /></Link></p>
      </section>

      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'Movie',
        name: movie.title,
        image: movie.poster,
        description: movie.description,
        genre: movie.genre,
        contentRating: movie.rating,
        datePublished: movie.year,
        director: movie.director ? { '@type': 'Person', name: movie.director } : undefined,
        actor: movie.cast.slice(0, 5).map((person) => ({ '@type': 'Person', name: person.name })),
        aggregateRating: movie.score ? { '@type': 'AggregateRating', ratingValue: movie.score, bestRating: '10', ratingCount: 1 } : undefined,
        trailer: movie.trailer ? { '@type': 'VideoObject', name: `${movie.title} trailer`, contentUrl: movie.trailer, thumbnailUrl: movie.poster, uploadDate: movie.year, description: `Official trailer for ${movie.title}` } : undefined,
        url: absoluteUrl(href),
      }} />
    </PageShell>
  )
}
