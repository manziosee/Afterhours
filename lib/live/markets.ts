import { fetchJson, getRss, mergeNews, type NewsItem } from './fetch'

export type Quote = { symbol: string; name: string; group: 'Indices' | 'Stocks' | 'Commodities'; price: number; change: number; currency?: string; spark: number[] }
export type Coin = { id: string; name: string; symbol: string; image: string; price: number; change24h: number; change7d: number; marketCap: number; volume: number; spark: number[] }
export type TrendingCoin = { name: string; symbol: string; image: string; rank?: number; change24h?: number }
export type Mood = { value: number; label: string; previous?: number }
export type Rate = { code: string; name: string; flag: string; perDollar: number }

const SYMBOLS: Array<Omit<Quote, 'price' | 'change' | 'currency' | 'spark'>> = [
  { symbol: '^GSPC', name: 'S&P 500', group: 'Indices' },
  { symbol: '^DJI', name: 'Dow Jones', group: 'Indices' },
  { symbol: '^IXIC', name: 'Nasdaq', group: 'Indices' },
  { symbol: '^FTSE', name: 'FTSE 100', group: 'Indices' },
  { symbol: '^GDAXI', name: 'DAX', group: 'Indices' },
  { symbol: '^N225', name: 'Nikkei 225', group: 'Indices' },
  { symbol: 'AAPL', name: 'Apple', group: 'Stocks' },
  { symbol: 'MSFT', name: 'Microsoft', group: 'Stocks' },
  { symbol: 'NVDA', name: 'Nvidia', group: 'Stocks' },
  { symbol: 'GOOGL', name: 'Alphabet', group: 'Stocks' },
  { symbol: 'AMZN', name: 'Amazon', group: 'Stocks' },
  { symbol: 'META', name: 'Meta', group: 'Stocks' },
  { symbol: 'TSLA', name: 'Tesla', group: 'Stocks' },
  { symbol: 'NFLX', name: 'Netflix', group: 'Stocks' },
  { symbol: 'GC=F', name: 'Gold', group: 'Commodities' },
  { symbol: 'SI=F', name: 'Silver', group: 'Commodities' },
  { symbol: 'CL=F', name: 'Crude oil (WTI)', group: 'Commodities' },
  { symbol: 'BZ=F', name: 'Brent oil', group: 'Commodities' },
  { symbol: 'NG=F', name: 'Natural gas', group: 'Commodities' },
  { symbol: 'KC=F', name: 'Coffee', group: 'Commodities' },
]

type Spark = { spark?: { result?: Array<{ symbol: string; response?: Array<{ meta?: { regularMarketPrice?: number; chartPreviousClose?: number; currency?: string; regularMarketChangePercent?: number }; indicators?: { quote?: Array<{ close?: Array<number | null> }> } }> }> } }

/** Stock indices, big tech and commodities, each with a one-month price line. */
export async function getQuotes(): Promise<Quote[]> {
  const chunks = [SYMBOLS.slice(0, 10), SYMBOLS.slice(10)]
  const responses = await Promise.all(chunks.map((chunk) => fetchJson<Spark>(`https://query1.finance.yahoo.com/v7/finance/spark?symbols=${chunk.map((item) => encodeURIComponent(item.symbol)).join(',')}&range=1mo&interval=1d`, 600)))
  const bySymbol = new Map(responses.flatMap((data) => data?.spark?.result ?? []).map((result) => [result.symbol, result.response?.[0]]))
  return SYMBOLS.flatMap((item) => {
    const data = bySymbol.get(item.symbol)
    const closes = (data?.indicators?.quote?.[0]?.close ?? []).filter((value): value is number => typeof value === 'number')
    const price = data?.meta?.regularMarketPrice ?? closes.at(-1)
    if (!price || closes.length < 2) return []
    const previous = closes.at(-1) === price ? closes.at(-2)! : closes.at(-1)!
    const change = data?.meta?.regularMarketChangePercent ?? ((price - previous) / previous) * 100
    return [{ ...item, price, change, currency: data?.meta?.currency, spark: closes }]
  })
}

type GeckoCoin = { id: string; name: string; symbol: string; image: string; current_price: number; market_cap: number; total_volume: number; price_change_percentage_24h_in_currency?: number; price_change_percentage_7d_in_currency?: number; sparkline_in_7d?: { price?: number[] } }

/** The biggest cryptocurrencies by market value, with a seven-day price line. */
export async function getCrypto(limit = 12): Promise<Coin[]> {
  const data = await fetchJson<GeckoCoin[]>(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${limit}&page=1&sparkline=true&price_change_percentage=24h,7d`, 600)
  return (data ?? []).map((coin) => {
    const prices = coin.sparkline_in_7d?.price ?? []
    const step = Math.max(1, Math.floor(prices.length / 42))
    return {
      id: coin.id,
      name: coin.name,
      symbol: coin.symbol.toUpperCase(),
      image: coin.image,
      price: coin.current_price,
      change24h: coin.price_change_percentage_24h_in_currency ?? 0,
      change7d: coin.price_change_percentage_7d_in_currency ?? 0,
      marketCap: coin.market_cap,
      volume: coin.total_volume,
      spark: prices.filter((_, index) => index % step === 0 || index === prices.length - 1),
    }
  })
}

/** Coins people are searching for most on CoinGecko in the last 24 hours. */
export async function getTrendingCoins(limit = 7): Promise<TrendingCoin[]> {
  const data = await fetchJson<{ coins?: Array<{ item: { name: string; symbol: string; small?: string; thumb?: string; market_cap_rank?: number; data?: { price_change_percentage_24h?: { usd?: number } } } }> }>('https://api.coingecko.com/api/v3/search/trending', 1800)
  return (data?.coins ?? []).slice(0, limit).map(({ item }) => ({ name: item.name, symbol: item.symbol.toUpperCase(), image: item.small ?? item.thumb ?? '', rank: item.market_cap_rank, change24h: item.data?.price_change_percentage_24h?.usd }))
}

/** The crypto Fear & Greed index (0 = extreme fear, 100 = extreme greed). */
export async function getMarketMood(): Promise<Mood | null> {
  const data = await fetchJson<{ data?: Array<{ value: string; value_classification: string }> }>('https://api.alternative.me/fng/?limit=2', 1800)
  const [today, yesterday] = data?.data ?? []
  if (!today) return null
  return { value: Number(today.value), label: today.value_classification, previous: yesterday ? Number(yesterday.value) : undefined }
}

export const CURRENCIES: Array<{ code: string; name: string; flag: string }> = [
  { code: 'RWF', name: 'Rwandan franc', flag: 'rw' },
  { code: 'KES', name: 'Kenyan shilling', flag: 'ke' },
  { code: 'UGX', name: 'Ugandan shilling', flag: 'ug' },
  { code: 'TZS', name: 'Tanzanian shilling', flag: 'tz' },
  { code: 'NGN', name: 'Nigerian naira', flag: 'ng' },
  { code: 'GHS', name: 'Ghanaian cedi', flag: 'gh' },
  { code: 'ZAR', name: 'South African rand', flag: 'za' },
  { code: 'EUR', name: 'Euro', flag: 'eu' },
  { code: 'GBP', name: 'British pound', flag: 'gb' },
  { code: 'JPY', name: 'Japanese yen', flag: 'jp' },
  { code: 'CNY', name: 'Chinese yuan', flag: 'cn' },
  { code: 'INR', name: 'Indian rupee', flag: 'in' },
  { code: 'CAD', name: 'Canadian dollar', flag: 'ca' },
  { code: 'AED', name: 'UAE dirham', flag: 'ae' },
]

/** How much of each currency one US dollar buys today. */
export async function getExchangeRates(): Promise<{ updated?: string; rates: Rate[] }> {
  const data = await fetchJson<{ time_last_update_utc?: string; rates?: Record<string, number> }>('https://open.er-api.com/v6/latest/USD', 3600)
  const rates = CURRENCIES.flatMap((currency) => (data?.rates?.[currency.code] ? [{ ...currency, perDollar: data.rates[currency.code] }] : []))
  return { updated: data?.time_last_update_utc, rates }
}

export async function getMarketNews(limit = 9): Promise<NewsItem[]> {
  const lists = await Promise.all([
    getRss('https://www.cnbc.com/id/100003114/device/rss/rss.html', 'CNBC', 12),
    getRss('https://feeds.content.dowjones.io/public/rss/mw_topstories', 'MarketWatch', 12),
    getRss('https://feeds.bbci.co.uk/news/business/rss.xml', 'BBC Business', 12),
  ])
  return mergeNews(lists, limit)
}

export async function getCryptoNews(limit = 6): Promise<NewsItem[]> {
  const lists = await Promise.all([getRss('https://cointelegraph.com/rss', 'Cointelegraph', 12), getRss('https://decrypt.co/feed', 'Decrypt', 12)])
  return mergeNews(lists, limit)
}
