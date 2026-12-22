import { ImageResponse } from 'next/og'
import { isLeague, LEAGUES } from '@/lib/live/leagues'
import { getMatch } from '@/lib/live/match'

export const alt = 'Match score'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const revalidate = 60

export default async function MatchImage({ params }: { params: Promise<{ league: string; id: string }> }) {
  const { league, id } = await params
  const match = isLeague(league) ? await getMatch(league, id) : null
  const label = isLeague(league) ? LEAGUES[league].label : 'Sport'
  const home = match?.home
  const away = match?.away
  const scored = match && match.state !== 'pre'
  const status = !match ? '' : match.state === 'post' ? 'FULL TIME' : match.state === 'in' ? `LIVE · ${match.status}` : new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).format(new Date(match.date)) + ' UTC'
  const side = (team: typeof home) => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 360, gap: 22 }}>
      {team?.logo ? <img src={team.logo} alt="" width={190} height={190} /> : <div style={{ width: 190, height: 190, borderRadius: 95, background: '#333', display: 'flex' }} />}
      <div style={{ fontSize: 40, fontWeight: 800, textAlign: 'center', lineHeight: 1.05, display: 'flex' }}>{team?.short ?? 'TBD'}</div>
    </div>
  )
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#111', color: '#fff', fontFamily: 'sans-serif', padding: '48px 60px', backgroundImage: `linear-gradient(120deg, #${away?.color ?? '333333'}55 0%, #111111 45%, #111111 55%, #${home?.color ?? '555555'}55 100%)` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 26, letterSpacing: 3 }}>
          <span style={{ fontWeight: 900 }}>AFTERHOURS.</span>
          <span style={{ display: 'flex', background: match?.state === 'in' ? '#e5383b' : '#ffffff', color: match?.state === 'in' ? '#fff' : '#111', borderRadius: 40, padding: '8px 22px', fontWeight: 800, fontSize: 24 }}>{label.toUpperCase()}</span>
        </div>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {side(away)}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <div style={{ display: 'flex', fontSize: scored ? 150 : 90, fontWeight: 900, letterSpacing: -4 }}>{scored ? `${away?.score ?? 0} – ${home?.score ?? 0}` : 'VS'}</div>
            <div style={{ display: 'flex', fontSize: 26, letterSpacing: 3, color: match?.state === 'in' ? '#ff6b6e' : '#bbbbbb', fontWeight: 700 }}>{status}</div>
          </div>
          {side(home)}
        </div>
      </div>
    ),
    size,
  )
}
