import { ImageResponse } from 'next/og'
import type { BoxOfficeWeek } from '@/lib/live/movies'

export const ogSize = { width: 1200, height: 630 }

/** Share card: "#1 at the box office" with the weekend's top 5. */
export function boxOfficeImage(data: BoxOfficeWeek) {
  const [top, ...rest] = data.rows
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#111', color: '#fff', fontFamily: 'sans-serif', padding: '50px 64px', backgroundImage: 'linear-gradient(135deg, #3a1d0b 0%, #111111 55%)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 26, letterSpacing: 3 }}>
          <span style={{ fontWeight: 900 }}>AFTERHOURS.</span>
          <span style={{ display: 'flex', background: '#ff7a3d', color: '#111', borderRadius: 40, padding: '8px 22px', fontWeight: 800, fontSize: 22 }}>BOX OFFICE · {data.dates.toUpperCase() || data.title.toUpperCase()}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 46 }}>
          <span style={{ fontSize: 28, color: '#ffb38a', letterSpacing: 4, fontWeight: 700 }}>#1 THIS WEEKEND</span>
          <span style={{ fontSize: top && top.title.length > 26 ? 76 : 96, fontWeight: 900, letterSpacing: -3, lineHeight: 1, marginTop: 10 }}>{top?.title ?? 'Box office'}</span>
          <span style={{ fontSize: 56, fontWeight: 800, color: '#ff7a3d', marginTop: 12 }}>{top?.weekend ?? ''}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto', gap: 8 }}>
          {rest.slice(0, 4).map((row) => (
            <div key={row.rank} style={{ display: 'flex', fontSize: 28, color: '#dddddd', gap: 18 }}>
              <span style={{ color: '#888', width: 40 }}>{row.rank}</span>
              <span style={{ flex: 1 }}>{row.title}</span>
              <span style={{ fontWeight: 700 }}>{row.weekend}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    ogSize,
  )
}
