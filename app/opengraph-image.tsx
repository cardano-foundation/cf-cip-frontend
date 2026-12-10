import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

// Site-wide share card (Open Graph; app/twitter-image.tsx re-exports it).
// cardano.org brand band: flat Cardano Blue, the Clarity logo top-left, the
// title in Chivo Light. Generated once at build time. Hex values are needed
// here because satori cannot read CSS variables; they are the base brand
// tokens --site-cardano-blue and --site-clarity (app/styles/tokens.css).

export const alt = 'Cardano Improvement Proposals'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const CARDANO_BLUE = '#0033ad'
const CLARITY = '#fffaf3'

export default async function Image() {
  // satori reads TTF / OTF only (no WOFF2, no variable axes): a static
  // Chivo Light instance from Google Fonts, licensed under assets/fonts/OFL.txt
  const [chivoLight, logo] = await Promise.all([
    readFile(join(process.cwd(), 'assets/fonts/Chivo-Light.ttf')),
    readFile(join(process.cwd(), 'public/brand/logo-dark.svg'), 'utf8'),
  ])
  const logoSrc = `data:image/svg+xml;base64,${Buffer.from(logo).toString('base64')}`

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 80,
          background: CARDANO_BLUE,
          color: CLARITY,
          fontFamily: 'Chivo',
          fontWeight: 300,
        }}
      >
        {/* logo-dark.svg is 142.229 × 28.6816 */}
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={logoSrc} width={298} height={60} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div
            style={{
              fontSize: 72,
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
              maxWidth: 900,
            }}
          >
            Cardano Improvement Proposals
          </div>
          <div style={{ fontSize: 28, lineHeight: 1.4, opacity: 0.8 }}>
            CIPs and CPSs · cips.cardano.org
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Chivo', data: chivoLight, style: 'normal', weight: 300 },
      ],
    },
  )
}
