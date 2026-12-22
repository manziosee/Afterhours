'use client'

import { useState } from 'react'
import Link from 'next/link'
import { teamHref, type LeagueKey } from '@/lib/live/leagues'
import { STANDINGS_LEAGUES, type StandingsTable } from '@/lib/live/standings-config'

export function Standings({ tables, linkLeague }: { tables: StandingsTable[]; linkLeague?: LeagueKey | Partial<Record<string, LeagueKey>> }) {
  const [activeKey, setActiveKey] = useState(tables[0]?.key)
  const [groupIndex, setGroupIndex] = useState(0)
  const table = tables.find((item) => item.key === activeKey) ?? tables[0]
  if (!table) return <p className="live-empty">Standings are refreshing — check back shortly.</p>

  const config = STANDINGS_LEAGUES[table.key]
  const group = table.groups[Math.min(groupIndex, table.groups.length - 1)]
  const isPoll = config.kind === 'poll'
  const league = typeof linkLeague === 'string' ? linkLeague : linkLeague?.[table.key]

  return (
    <div className="standings">
      {tables.length > 1 && (
      <div className="league-tabs" role="tablist" aria-label="Standings by league">
          {tables.map((item) => (
            <button key={item.key} type="button" role="tab" aria-selected={item.key === table.key} className={`league-tab ${item.key === table.key ? 'is-active' : ''}`} onClick={() => { setActiveKey(item.key); setGroupIndex(0) }}>
              {STANDINGS_LEAGUES[item.key].label}
            </button>
          ))}
        </div>
      )}

      <div className="standings-head">
        <div>
          <h3>{config.label}</h3>
          <span>{table.season}{isPoll ? '' : ` · ${group.rows.length} teams`}</span>
        </div>
        {table.groups.length > 1 && (
          <div className="group-switch" role="group" aria-label="Conference">
            {table.groups.map((item, index) => (
              <button key={item.name} type="button" className={index === groupIndex ? 'is-active' : ''} onClick={() => setGroupIndex(index)}>{item.name.replace(/ Conference$/, '').replace('National Football', 'NFC').replace('American Football', 'AFC')}</button>
            ))}
          </div>
        )}
      </div>

      <div className="standings-scroll">
        <table className="standings-table">
          <thead>
            <tr>
              <th className="col-rank">#</th>
              <th className="col-team">{isPoll ? 'Team' : 'Club'}</th>
              {table.columns.map((column) => <th key={column}>{column}</th>)}
            </tr>
          </thead>
          <tbody>
            {group.rows.map((row) => (
              <tr key={`${row.abbr}-${row.rank}`} className={row.zone ? `zone-${row.zone}` : ''}>
                <td className="col-rank font-mono">{row.rank}</td>
                <td className="col-team"><span className="table-team">{row.logo ? <img src={row.logo} alt="" width={22} height={22} loading="lazy" /> : <i className="logo-dot" />}{league && row.id ? <Link href={teamHref(league, row.id, row.team)} className="table-link"><span className="team-full">{row.team}</span><span className="team-abbr">{row.abbr}</span></Link> : <><span className="team-full">{row.team}</span><span className="team-abbr">{row.abbr}</span></>}</span></td>
                {row.values.map((value, index) => <td key={index} className={index === row.values.length - 1 && !isPoll ? 'col-strong' : ''}>{value}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {config.legend && (
        <ul className="standings-legend">
          {config.legend.map((item) => <li key={item.zone}><i className={`legend-${item.zone}`} />{item.label}</li>)}
        </ul>
      )}
      <p className="data-credit">Standings & rankings: ESPN · {isPoll ? 'Updated weekly with the latest poll' : 'Updated after every game'}</p>
    </div>
  )
}
