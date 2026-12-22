import { getArtNews, getDailyArtworks } from '@/lib/live/art'
import { getBoxOffice, getEntertainmentNews, getItunesChart, getMovieNews, getTopPodcasts, getTrendingMovies, getUpcomingMovies } from '@/lib/live/movies'
import { getMusicNews, getTopAlbums, getTopSongs } from '@/lib/live/music'
import { getAllScoreboards, getSportNews } from '@/lib/live/sports'
import { getAllStandings } from '@/lib/live/standings'
import type { Category } from '@/lib/site'
import { ArtGallery, ChartList, HubHeading, NewsGrid, PosterRail } from './blocks'
import { BoxOfficeTable, MediaTable, moviesToRows } from './data-tables'
import { Scoreboard } from './scoreboard'
import { Standings } from './standings'

async function SportHub() {
  const [boards, standings, news] = await Promise.all([getAllScoreboards(), getAllStandings(), getSportNews()])
  return (
    <>
      <section className="hub section-wrap" id="scores">
        <HubHeading kicker="LIVE SCORES & FIXTURES" title="Match" emphasis="centre" note="Football, NFL, NBA, NHL and college sports — updating automatically while games are live." />
        <Scoreboard initial={boards} />
      </section>
      <section className="hub section-wrap" id="standings">
        <HubHeading kicker="FULL STANDINGS & RANKINGS" title="League" emphasis="tables" note="Every club, every conference — plus the AP Top 25 for college basketball and the CFP rankings." />
        <Standings tables={standings} />
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker="TRANSFER & TRADE MARKET" title="The" emphasis="market" note="Signings, trades, contracts and rumours from across the leagues." />
        <div className="market-columns"><NewsGrid items={news.market} compact /></div>
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker="LATEST HEADLINES" title="Around the" emphasis="grounds" />
        <NewsGrid items={news.headlines} />
      </section>
    </>
  )
}

async function MoviesHub() {
  const [boxOffice, trending, upcoming, news] = await Promise.all([getBoxOffice(10), getTrendingMovies(14), getUpcomingMovies(14), getMovieNews(9)])
  return (
    <>
      <section className="hub section-wrap" id="box-office">
        <HubHeading kicker="IN CINEMAS THIS WEEKEND" title="Box" emphasis="office" note="The top 10 films at the US & Canada box office, with weekend takings, theaters and running totals." />
        <BoxOfficeTable {...boxOffice} />
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker="TRENDING THIS WEEK" title="What everyone's" emphasis="watching" note="Live from the iTunes movie chart — the films people are buying and renting at home right now." />
        <PosterRail movies={trending} label={(_, index) => `#${index + 1}`} />
        <div className="table-pair">
          <MediaTable title="Most watched at home" note="Top 10 films on iTunes today" rows={moviesToRows(trending.slice(0, 10))} credit="Source: iTunes US movie chart" square={false} />
          <MediaTable title="On screens at home" note="Top TV seasons on iTunes today" rows={await getItunesChart('toptvseasons', 10)} credit="Source: iTunes US TV chart" />
        </div>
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
  const [songs, albums, videos, news] = await Promise.all([getTopSongs(10), getTopAlbums(10), getItunesChart('topmusicvideos', 10), getMusicNews(9)])
  return (
    <>
      <section className="hub section-wrap">
        <HubHeading kicker="THE CHARTS, TODAY" title="Most" emphasis="played" note="Apple Music's most-played songs and albums in the US, refreshed daily." />
        <div className="chart-columns"><ChartList title="Top songs" items={songs.items} /><ChartList title="Top albums" items={albums.items} /></div>
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker="WHAT PEOPLE ARE WATCHING" title="Music video" emphasis="chart" note="The most-watched music videos on iTunes today." />
        <MediaTable title="Top music videos" note="US · updated daily" rows={videos} credit="Source: iTunes US music video chart" />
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
  const [news, trending, tv, podcasts] = await Promise.all([getEntertainmentNews(9), getTrendingMovies(10), getItunesChart('toptvseasons', 10), getTopPodcasts(10)])
  return (
    <>
      <section className="hub section-wrap">
        <HubHeading kicker="WHAT PEOPLE ARE WATCHING & HEARING" title="Today's" emphasis="charts" note="Top TV shows and podcasts in the US right now." />
        <div className="table-pair">
          <MediaTable title="Top TV shows" note="iTunes · updated daily" rows={tv} credit="Source: iTunes US TV chart" />
          <MediaTable title="Top podcasts" note="Apple Podcasts · updated daily" rows={podcasts} credit="Source: Apple Podcasts US chart" />
        </div>
      </section>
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
