import { getArtNews, getDailyArtworks } from '@/lib/live/art'
import { getEntertainmentNews, getMovieNews, getTrendingMovies, getUpcomingMovies } from '@/lib/live/movies'
import { getMusicNews, getTopAlbums, getTopSongs } from '@/lib/live/music'
import { getAllScoreboards, getPremierLeagueTable, getSportNews } from '@/lib/live/sports'
import type { Category } from '@/lib/site'
import { ArtGallery, ChartList, HubHeading, LeagueTable, NewsGrid, PosterRail } from './blocks'
import { Scoreboard } from './scoreboard'

async function SportHub() {
  const [boards, table, news] = await Promise.all([getAllScoreboards(), getPremierLeagueTable(), getSportNews()])
  return (
    <>
      <section className="hub section-wrap" id="scores">
        <HubHeading kicker="LIVE SCORES & FIXTURES" title="Match" emphasis="centre" note="Football, NFL, NBA, NHL and more — updating automatically while games are live." />
        <Scoreboard initial={boards} />
      </section>
      <section className="hub section-wrap hub-split">
        <div>
          <HubHeading kicker="TRANSFER & TRADE MARKET" title="The" emphasis="market" note="Signings, trades, contracts and rumours from across the leagues." />
          <NewsGrid items={news.market} compact />
        </div>
        <LeagueTable season={table.season} rows={table.rows} />
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker="LATEST HEADLINES" title="Around the" emphasis="grounds" />
        <NewsGrid items={news.headlines} />
      </section>
    </>
  )
}

async function MoviesHub() {
  const [trending, upcoming, news] = await Promise.all([getTrendingMovies(14), getUpcomingMovies(14), getMovieNews(9)])
  return (
    <>
      <section className="hub section-wrap">
        <HubHeading kicker="TRENDING THIS WEEK" title="What everyone's" emphasis="watching" note="Live from the iTunes movie chart — the films people are buying and renting right now." />
        <PosterRail movies={trending} label={(_, index) => `#${index + 1}`} />
      </section>
      {upcoming.length > 0 && (
        <section className="hub section-wrap">
          <HubHeading kicker="COMING SOON TO CINEMAS" title="Mark your" emphasis="calendar" />
          <PosterRail movies={upcoming} label={(movie) => movie.release ?? 'Soon'} />
        </section>
      )}
      <section className="hub section-wrap">
        <HubHeading kicker="MOVIE NEWS" title="From the" emphasis="industry" note="Box office, casting, trailers and release dates." />
        <NewsGrid items={news} />
      </section>
    </>
  )
}

async function MusicHub() {
  const [songs, albums, news] = await Promise.all([getTopSongs(10), getTopAlbums(10), getMusicNews(9)])
  return (
    <>
      <section className="hub section-wrap">
        <HubHeading kicker="THE CHARTS, TODAY" title="Most" emphasis="played" note="Apple Music's most-played songs and albums in the US, refreshed daily." />
        <div className="chart-columns"><ChartList title="Top songs" items={songs.items} /><ChartList title="Top albums" items={albums.items} /></div>
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker="MUSIC NEWS" title="Heard it" emphasis="first" />
        <NewsGrid items={news} />
      </section>
    </>
  )
}

async function ArtHub() {
  const [works, news] = await Promise.all([getDailyArtworks(8), getArtNews(9)])
  return (
    <>
      <section className="hub section-wrap hub-dark">
        <HubHeading kicker="TODAY'S GALLERY" title="Eight paintings," emphasis="one day only" note="A fresh selection from the Cleveland Museum of Art's open-access collection, rotating every 24 hours." />
        <ArtGallery works={works} />
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker="ART WORLD NEWS" title="Exhibitions, auctions &" emphasis="discoveries" />
        <NewsGrid items={news} />
      </section>
    </>
  )
}

async function EntertainmentHub() {
  const [news, trending] = await Promise.all([getEntertainmentNews(9), getTrendingMovies(10)])
  return (
    <>
      <section className="hub section-wrap">
        <HubHeading kicker="TV, STREAMING & SHOWBIZ" title="What's" emphasis="happening" />
        <NewsGrid items={news} />
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker="FOR MOVIE NIGHT" title="Trending" emphasis="now" />
        <PosterRail movies={trending} label={(_, index) => `#${index + 1}`} />
      </section>
    </>
  )
}

export function CategoryHub({ category }: { category: Category }) {
  switch (category) {
    case 'Sport': return <SportHub />
    case 'Movies': return <MoviesHub />
    case 'Music': return <MusicHub />
    case 'Art': return <ArtHub />
    case 'Entertainment': return <EntertainmentHub />
    default: return null
  }
}
