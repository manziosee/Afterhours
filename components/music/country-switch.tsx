import Link from 'next/link'
import { CHART_COUNTRIES, flagUrl, type ChartCountry } from '@/lib/live/music'

export function CountrySwitch({ active }: { active?: ChartCountry }) {
  return (
    <nav className="country-switch" aria-label="Charts by country">
      {(Object.keys(CHART_COUNTRIES) as ChartCountry[]).map((code) => (
        <Link prefetch={false} key={code} href={`/charts/${code}`} className={code === active ? 'is-active' : ''} aria-current={code === active ? 'page' : undefined}>
          <img src={flagUrl(code)} alt="" width={20} height={15} className="flag" />{CHART_COUNTRIES[code].name}
        </Link>
      ))}
    </nav>
  )
}
