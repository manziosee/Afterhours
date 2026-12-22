import type { Coin, Mood, Quote, TrendingCoin } from '@/lib/live/markets'

export function formatPrice(value: number, currency = 'USD') {
  const digits = value >= 1000 ? 0 : value >= 1 ? 2 : value >= 0.01 ? 4 : 6
  const symbol = currency === 'USD' ? '$' : currency === 'GBp' ? '' : currency === 'EUR' ? '€' : currency === 'JPY' ? '¥' : currency === 'GBP' ? '£' : ''
  return `${symbol}${value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`
}

export function formatBig(value: number) {
  if (value >= 1e12) return `$${(value / 1e12).toFixed(2)}T`
  if (value >= 1e9) return `$${(value / 1e9).toFixed(1)}B`
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`
  return `$${value.toLocaleString('en-US')}`
}

export function Change({ value }: { value: number }) {
  const up = value >= 0
  return <span className={`chg ${up ? 'is-up' : 'is-down'}`}>{up ? '▲' : '▼'} {Math.abs(value).toFixed(2)}%</span>
}

/** A tiny price line. Green when the period ended higher than it started. */
export function Sparkline({ points, width = 120, height = 36 }: { points: number[]; width?: number; height?: number }) {
  if (points.length < 2) return null
  const min = Math.min(...points)
  const max = Math.max(...points)
  const range = max - min || 1
  const coords = points.map((point, index) => [(index / (points.length - 1)) * width, height - 3 - ((point - min) / range) * (height - 6)])
  const line = coords.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const up = points.at(-1)! >= points[0]
  return (
    <svg className={`spark ${up ? 'is-up' : 'is-down'}`} viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden="true" preserveAspectRatio="none">
      <path d={`${line} L${width},${height} L0,${height} Z`} className="spark-fill" />
      <path d={line} className="spark-line" />
    </svg>
  )
}

export function QuoteGrid({ quotes }: { quotes: Quote[] }) {
  return (
    <div className={`quote-grid ${quotes.length % 4 === 0 && quotes.length % 6 !== 0 ? 'cols-4' : 'cols-6'}`}>
      {quotes.map((quote) => (
        <article key={quote.symbol} className="quote-tile">
          <div className="quote-top"><strong>{quote.name}</strong><small className="font-mono">{quote.symbol.replace(/^\^/, '').replace('=F', '')}</small></div>
          <div className="quote-price">{formatPrice(quote.price, quote.group === 'Indices' ? '' : quote.currency)}</div>
          <div className="quote-foot"><Change value={quote.change} /><Sparkline points={quote.spark} width={96} height={32} /></div>
        </article>
      ))}
    </div>
  )
}

export function CryptoTable({ coins }: { coins: Coin[] }) {
  return (
    <div className="data-card">
      <div className="standings-scroll">
        <table className="standings-table data-table crypto-table">
          <thead><tr><th className="col-rank">#</th><th className="col-team">Coin</th><th>Price</th><th>24h</th><th>7 days</th><th>Market value</th><th>Volume (24h)</th><th>Last 7 days</th></tr></thead>
          <tbody>
            {coins.map((coin, index) => (
              <tr key={coin.id}>
                <td className="col-rank font-mono">{index + 1}</td>
                <td className="col-team"><span className="coin-cell"><img src={coin.image} alt="" width={26} height={26} loading="lazy" /><strong>{coin.name}</strong><small>{coin.symbol}</small></span></td>
                <td className="col-strong font-mono">{formatPrice(coin.price)}</td>
                <td><Change value={coin.change24h} /></td>
                <td><Change value={coin.change7d} /></td>
                <td className="font-mono">{formatBig(coin.marketCap)}</td>
                <td className="font-mono">{formatBig(coin.volume)}</td>
                <td><Sparkline points={coin.spark} width={110} height={30} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="data-credit">Prices in US dollars · Source: CoinGecko · Updated every 10 minutes</p>
    </div>
  )
}

export function MoodGauge({ mood }: { mood: Mood }) {
  const angle = -90 + (mood.value / 100) * 180
  const delta = mood.previous === undefined ? undefined : mood.value - mood.previous
  return (
    <article className="mood-card">
      <span className="section-kicker">CRYPTO MOOD</span>
      <svg viewBox="0 0 200 112" className="mood-gauge" aria-hidden="true">
        <defs><linearGradient id="mood-grad" x1="0" x2="1"><stop offset="0" stopColor="#e5484d" /><stop offset=".5" stopColor="#f5b52e" /><stop offset="1" stopColor="#1f9d55" /></linearGradient></defs>
        <path d="M14,100 A86,86 0 0 1 186,100" fill="none" stroke="url(#mood-grad)" strokeWidth="16" strokeLinecap="round" />
        <g transform={`rotate(${angle} 100 100)`}><line x1="100" y1="100" x2="100" y2="30" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></g>
        <circle cx="100" cy="100" r="8" fill="currentColor" />
      </svg>
      <strong className="mood-value">{mood.value}</strong>
      <span className="mood-label">{mood.label}</span>
      {delta !== undefined && <small>{delta === 0 ? 'Same as yesterday' : `${delta > 0 ? 'Up' : 'Down'} ${Math.abs(delta)} from yesterday`}</small>}
      <p>The Fear &amp; Greed index reads volatility, volume and social buzz. Low numbers mean investors are nervous; high numbers mean they’re eager.</p>
    </article>
  )
}

export function TrendingCoins({ coins }: { coins: TrendingCoin[] }) {
  return (
    <article className="mood-card trending-coins">
      <span className="section-kicker">MOST SEARCHED COINS TODAY</span>
      <ol>
        {coins.map((coin, index) => (
          <li key={coin.symbol + index}>
            <span className="font-mono">{index + 1}</span>
            {coin.image && <img src={coin.image} alt="" width={24} height={24} loading="lazy" />}
            <strong>{coin.name}</strong><small>{coin.symbol}{coin.rank ? ` · #${coin.rank}` : ''}</small>
            {coin.change24h !== undefined && <Change value={coin.change24h} />}
          </li>
        ))}
      </ol>
    </article>
  )
}
