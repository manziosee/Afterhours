import { ImageResponse } from 'next/og'
import { CATEGORIES, categoryMeta, site } from '@/lib/site'

export const alt = `${site.name} — ${site.tagline}`
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#171716', color: '#f7f7f5', padding: '64px 72px', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 22, letterSpacing: 4, color: '#b7b7b3' }}>
          <span>AFTERHOURS.</span>
          <span>{site.tagline.toUpperCase()}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 120, fontWeight: 800, letterSpacing: -6, lineHeight: 0.9 }}>
          <span>For the culture</span>
          <span style={{ fontFamily: 'serif', fontWeight: 400, fontStyle: 'italic', color: '#b7b7b3' }}>curious.</span>
        </div>
        <div style={{ display: 'flex', gap: 14 }}>
          {CATEGORIES.map((category) => (
            <div key={category} style={{ display: 'flex', alignItems: 'center', gap: 10, border: '1px solid #444', borderRadius: 40, padding: '10px 20px', fontSize: 22 }}>
              <div style={{ width: 12, height: 12, borderRadius: 12, background: categoryMeta[category].accent }} />
              {category}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  )
}
