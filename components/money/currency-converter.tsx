'use client'

import { useMemo, useState } from 'react'
import { ArrowLeftRight } from 'lucide-react'
import type { Rate } from '@/lib/live/markets'

const flag = (code: string) => `https://flagcdn.com/w40/${code}.png`

export function CurrencyConverter({ rates, updated }: { rates: Rate[]; updated?: string }) {
  const all = useMemo(() => [{ code: 'USD', name: 'US dollar', flag: 'us', perDollar: 1 }, ...rates], [rates])
  const [amount, setAmount] = useState('100')
  const [from, setFrom] = useState('USD')
  const [to, setTo] = useState(rates.find((rate) => rate.code === 'RWF') ? 'RWF' : rates[0]?.code ?? 'EUR')
  const fromRate = all.find((rate) => rate.code === from)?.perDollar ?? 1
  const toRate = all.find((rate) => rate.code === to)?.perDollar ?? 1
  const value = Number(amount.replace(/,/g, '')) || 0
  const result = (value / fromRate) * toRate
  const digits = result >= 100 ? 0 : 2

  return (
    <div className="fx-layout">
      <div className="fx-converter data-card">
        <h3>Currency converter</h3>
        <label className="fx-amount"><span>Amount</span><input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} aria-label="Amount" /></label>
        <div className="fx-pair">
          <label><span>From</span><select value={from} onChange={(event) => setFrom(event.target.value)}>{all.map((rate) => <option key={rate.code} value={rate.code}>{rate.code} — {rate.name}</option>)}</select></label>
          <button type="button" className="fx-swap" aria-label="Swap currencies" onClick={() => { setFrom(to); setTo(from) }}><ArrowLeftRight size={16} /></button>
          <label><span>To</span><select value={to} onChange={(event) => setTo(event.target.value)}>{all.map((rate) => <option key={rate.code} value={rate.code}>{rate.code} — {rate.name}</option>)}</select></label>
        </div>
        <p className="fx-result"><small>{value.toLocaleString('en-US')} {from} =</small><strong>{result.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits })} <em>{to}</em></strong></p>
        <p className="data-credit">Mid-market rates{updated ? ` · updated ${new Date(updated).toUTCString().slice(5, 16)}` : ''} · Source: ExchangeRate-API</p>
      </div>
      <div className="fx-board data-card">
        <h3>One US dollar buys</h3>
        <ul>
          {rates.map((rate) => (
            <li key={rate.code}>
              <img src={flag(rate.flag)} alt="" width={22} height={15} loading="lazy" />
              <span><strong>{rate.code}</strong><small>{rate.name}</small></span>
              <b className="font-mono">{rate.perDollar.toLocaleString('en-US', { maximumFractionDigits: rate.perDollar >= 100 ? 0 : 3 })}</b>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
