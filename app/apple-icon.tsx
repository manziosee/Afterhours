import { ImageResponse } from 'next/og'

export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#141416' }}>
        <svg width="150" height="150" viewBox="0 0 64 64">
          <defs>
            <linearGradient id="g" x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#ffb347" />
              <stop offset=".5" stopColor="#ff5e62" />
              <stop offset="1" stopColor="#7b5cff" />
            </linearGradient>
          </defs>
          <path d="M40.5 13.5A20 20 0 1 0 50.5 46 16 16 0 1 1 40.5 13.5Z" fill="url(#g)" />
          <path d="M46 14l1.6 3.9 3.9 1.6-3.9 1.6L46 25l-1.6-3.9-3.9-1.6 3.9-1.6z" fill="#fff" />
          <circle cx="52" cy="30" r="1.6" fill="#fff" opacity=".7" />
        </svg>
      </div>
    ),
    size,
  )
}
