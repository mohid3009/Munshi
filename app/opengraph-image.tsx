// Social sharing image, generated at build time with the built-in ImageResponse (no dependency).
// Flat sand and charcoal from DESIGN.md; no gradient. Latin only (the default font has no Indic glyphs).
import { ImageResponse } from 'next/og'

export const alt = 'Munshi: find the right office for your complaint in Tamil Nadu'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: 96,
          background: '#F3ECDF',
          color: '#24221F',
        }}
      >
        <div style={{ fontSize: 56, fontWeight: 700 }}>Munshi</div>
        <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, marginTop: 32, maxWidth: 900 }}>
          The right office for your complaint, without the runaround.
        </div>
        <div style={{ fontSize: 32, color: '#55504A', marginTop: 40 }}>
          Free, no account. English, Hindi and Tamil.
        </div>
      </div>
    ),
    size,
  )
}
