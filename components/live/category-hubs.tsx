import { getArtNews, getCollections, getDailyArtworks, getDesignNews } from '@/lib/live/art'
import { getArtistsBornToday, getCultureNews, getMostPlayedGames, getTopAudiobooks, getTopBooks, getTrendingSearches, getWikipediaToday } from '@/lib/live/culture'
import { getBoxOffice, getEntertainmentNews, getItunesChart, getMovieNews, getTopPodcasts, getTrendingMovies, getUpcomingMovies } from '@/lib/live/movies'
import { getMusicNews, getTopAlbums, getTopSongs } from '@/lib/live/music'
import Link from 'next/link'
import { getFormulaOne, getTennis, getUfcCard } from '@/lib/live/events'
import { LEAGUE_ORDER, LEAGUES, leagueHref, type LeagueKey } from '@/lib/live/leagues'
import { getAllScoreboards, getSportNews } from '@/lib/live/sports'
import { FormulaOneCard, GolfCard, TennisCard, UfcCard, WorldSportCard } from '@/components/sport/more-sports'
import { getGolf, getWorldSports } from '@/lib/live/world-sports'
import { MyTeams } from '@/components/sport/my-teams'
import { CountrySwitch } from '@/components/music/country-switch'
import { getAllStandings } from '@/lib/live/standings'
import type { Category } from '@/lib/site'
import { getCrypto, getCryptoNews, getExchangeRates, getMarketMood, getMarketNews, getQuotes, getTrendingCoins } from '@/lib/live/markets'
import { CryptoTable, MoodGauge, QuoteGrid, TrendingCoins } from '@/components/money/market-blocks'
import { CurrencyConverter } from '@/components/money/currency-converter'
import { ArtGallery, ChartList, HubHeading, NewsGrid, PosterRail } from './blocks'
import { BoxOfficeTable, MediaTable, moviesToRows } from './data-tables'
import { Scoreboard } from './scoreboard'
import { Standings } from './standings'
import { CollectionTabs } from './collection-tabs'
import { GamesTable, HistoryList, MostReadTable, PictureOfTheDay, TrendingSearches, WikiNews } from './culture-blocks'

async function SportHub() {
  const [boards, standings, news, f1, ufc, tennis, golf, world] = await Promise.all([getAllScoreboards(), getAllStandings(), getSportNews(), getFormulaOne(), getUfcCard(), getTennis(), getGolf(), getWorldSports()])
  const standingsLinks = Object.fromEntries(LEAGUE_ORDER.filter((key) => LEAGUES[key].standings).map((key) => [LEAGUES[key].standings, key])) as Record<string, LeagueKey>
  return (
    <>
      <section className="hub section-wrap" id="scores">
        <HubHeading kicker="LIVE SCORES & FIXTURES" title="Match" emphasis="centre" note="Football, NFL, NBA, NHL, MLB and college sports — tap any game for the full match centre." />
        <MyTeams initial={boards} />
        <Scoreboard initial={boards} />
        <nav className="league-directory" aria-label="Leagues">
          {LEAGUE_ORDER.map((key) => <Link prefetch={false} key={key} href={leagueHref(key)}><b>{LEAGUES[key].label}</b><span>{LEAGUES[key].sport}</span></Link>)}
        </nav>
      </section>
      {(f1 || ufc || tennis.length > 0 || golf.length > 0) && (
        <section className="hub section-wrap" id="more-sports">
          <HubHeading kicker="F1 · UFC · TENNIS · GOLF" title="Beyond the" emphasis="leagues" note="The latest Grand Prix, the next fight card, the tennis tours and golf leaderboards." />
          <div className="event-grid">
            {f1 && <FormulaOneCard race={f1} />}
            {ufc && <UfcCard card={ufc} />}
            {tennis.map((event) => <TennisCard key={event.tour} event={event} />)}
            {golf.map((event) => <GolfCard key={event.tour} event={event} />)}
          </div>
        </section>
      )}
      <section className="hub section-wrap" id="world-sports">
        <HubHeading kicker="CRICKET · RUGBY · VOLLEYBALL · FIELD HOCKEY · TABLE TENNIS" title="Around the" emphasis="world" note="Live scores and results from every continent, with the latest headlines when there are no games on." />
        <div className="event-grid world-grid">
          {world.map((sport) => <WorldSportCard key={sport.key} sport={sport} />)}
        </div>
      </section>
      <section className="hub section-wrap" id="standings">
        <HubHeading kicker="FULL STANDINGS & RANKINGS" title="League" emphasis="tables" note="Every club, every conference — tap a team for its fixtures, results and news." />
        <Standings tables={standings} linkLeague={standingsLinks} />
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
        <HubHeading kicker="THE CHARTS, TODAY" title="Most" emphasis="played" note="Apple Music's most-played songs and albums in the US, refreshed daily. Tap ▶ for a preview, or a name for the artist page." />
        <div className="chart-columns"><ChartList title="Top songs" items={songs.items} />{albums.items.length > 0 && <ChartList title="Top albums" items={albums.items} />}</div>
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker="CHARTS AROUND THE WORLD" title="What the world is" emphasis="playing" note="Today's top 25 in Rwanda, Kenya, Nigeria, South Africa, the UK, France and more." />
        <CountrySwitch />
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
  const [works, collections, wiki, born, news, design] = await Promise.all([getDailyArtworks(8), getCollections(), getWikipediaToday(), getArtistsBornToday(), getArtNews(9), getDesignNews(6)])
  return (
    <>
      <section className="hub section-wrap hub-dark">
        <HubHeading kicker="TODAY'S GALLERY" title="Eight paintings," emphasis="one day only" note="A fresh selection from the Cleveland Museum of Art's open-access collection, rotating every 24 hours." />
        <ArtGallery works={works} />
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker="EXPLORE THE COLLECTION" title="Beyond the" emphasis="canvas" note="Sculpture, drawings, ceramics and prints — highlights from the museum, reshuffled every day." />
        <CollectionTabs collections={collections.map(({ key, label, works: items }) => ({ key, label, works: items }))} />
      </section>
      <section className="hub section-wrap hub-split-even">
        <PictureOfTheDay picture={wiki.picture} />
        <HistoryList title="Artists born today" events={born} emptyText="No artist birthdays on record for today." />
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker="ART WORLD NEWS" title="Exhibitions, auctions &" emphasis="discoveries" note="From ARTnews, The Art Newspaper and The Guardian." />
        <NewsGrid items={news} />
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker="DESIGN & ARCHITECTURE" title="Made with" emphasis="intent" note="The latest in architecture, interiors and design from Dezeen." />
        <NewsGrid items={design} />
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

async function CultureHub() {
  const [wiki, trends, games, books, audiobooks, news] = await Promise.all([getWikipediaToday(), getTrendingSearches(12), getMostPlayedGames(10), getTopBooks(10), getTopAudiobooks(10), getCultureNews(9)])
  return (
    <>
      <section className="hub section-wrap">
        <HubHeading kicker="WHAT AMERICA IS SEARCHING" title="Trending" emphasis="right now" note="Today's fastest-rising searches on Google in the US, with the story behind each one." />
        <TrendingSearches trends={trends} />
        <p className="data-credit">Source: Google Trends · updated through the day</p>
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker="WHAT THE WORLD IS READING" title="The internet's" emphasis="reading list" note="The ten most-read Wikipedia articles of the day — a live snapshot of what everyone's curious about." />
        <MostReadTable articles={wiki.mostRead} date={wiki.mostReadDate} />
      </section>
      <section className="hub section-wrap hub-split-even">
        <div>
          <HubHeading kicker="IN THE NEWS" title="The world" emphasis="today" />
          <WikiNews items={wiki.news} />
        </div>
        <HistoryList title="On this day" events={wiki.onThisDay} emptyText="History is loading." />
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker="WHAT PEOPLE ARE PLAYING" title="Game" emphasis="night" note="The most-played games on Steam right now, by peak players today." />
        <GamesTable games={games} />
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker="WHAT PEOPLE ARE READING" title="On the" emphasis="bestseller list" note="Apple Books' top-selling ebooks and audiobooks in the US, updated daily." />
        <div className="table-pair">
          <MediaTable title="Top books" note="Apple Books · paid" rows={books} credit="Source: Apple Books US chart" square={false} />
          <MediaTable title="Top audiobooks" note="Apple Books · audiobooks" rows={audiobooks} credit="Source: Apple Books US chart" square={false} />
        </div>
      </section>
      <section className="hub section-wrap">
        <HubHeading kicker="CULTURE NEWS" title="Talk of the" emphasis="town" note="From The Guardian and NPR." />
        <NewsGrid items={news} />
      </section>
    </>
  )
}

async function MoneyHub() {
  const [quotes, coins, trending, mood, fx, news, cryptoNews] = await Promise.all([getQuotes(), getCrypto(12), getTrendingCoins(7), getMarketMood(), getExchangeRates(), getMarketNews(9), getCryptoNews(6)])
  const groups = (['Indices', 'Stocks', 'Commodities'] as const).map((group) => ({ group, quotes: quotes.filter((quote) => quote.group === group) })).filter((entry) => entry.quotes.length)
  const titles = { Indices: ['World', 'markets', 'The big stock indices from New York, London, Frankfurt and Tokyo — today’s move and the last month.'], Stocks: ['Big', 'tech', 'The companies everyone talks about, priced live in US dollars.'], Commodities: ['Gold, oil &', 'more', 'What the world pays for gold, silver, oil, gas and coffee.'] } as const
  return (
    <>
      {groups.length === 0 && <section className="hub section-wrap"><p className="live-empty">Market prices are refreshing — check back in a few minutes.</p></section>}
      {groups.map(({ group, quotes: list }, index) => (
        <section key={group} className="hub section-wrap" id={group.toLowerCase()}>
          <HubHeading kicker={index === 0 ? 'MARKETS TODAY' : group.toUpperCase()} title={titles[group][0]} emphasis={titles[group][1]} note={titles[group][2]} />
          <QuoteGrid quotes={list} />
        </section>
      ))}
      <section className="hub section-wrap" id="crypto">
        <HubHeading kicker="CRYPTO, LIVE" title="Crypto" emphasis="prices" note="The 12 biggest coins by market value, with 24-hour and 7-day moves." />
        {coins.length ? <CryptoTable coins={coins} /> : <p className="live-empty">Crypto prices are refreshing — check back in a few minutes.</p>}
        {(mood || trending.length > 0) && <div className="mood-row">{mood && <MoodGauge mood={mood} />}{trending.length > 0 && <TrendingCoins coins={trending} />}</div>}
      </section>
      {fx.rates.length > 0 && (
        <section className="hub section-wrap" id="currencies">
          <HubHeading kicker="EXCHANGE RATES" title="Your money," emphasis="converted" note="Today’s rates for the Rwandan franc, Kenyan and Ugandan shillings, naira, rand, euro, pound and more." />
          <CurrencyConverter rates={fx.rates} updated={fx.updated} />
        </section>
      )}
      <section className="hub section-wrap">
        <HubHeading kicker="BUSINESS & MARKETS NEWS" title="Behind the" emphasis="numbers" />
        <NewsGrid items={news} />
      </section>
      {cryptoNews.length > 0 && (
        <section className="hub section-wrap">
          <HubHeading kicker="CRYPTO NEWS" title="On the" emphasis="blockchain" />
          <div className="market-columns"><NewsGrid items={cryptoNews} compact /></div>
        </section>
      )}
      <p className="section-wrap money-note">Prices are for information only and can be delayed. Nothing here is financial advice.</p>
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
    case 'Culture': return <CultureHub />
    case 'Money': return <MoneyHub />
    default: return null
  }
}
