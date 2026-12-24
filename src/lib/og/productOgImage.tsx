import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

export const OG_SIZE = { width: 1200, height: 630 }

// The shop window by day (globals.css, .band-sky)
const SKY = '#E4EBF9'
const COBALT = '#1F3F9E'
const INK = '#13214D'
const MUTED = '#55628A'

export interface ProductOgData {
  name: string
  price: string
  /** e.g. "ca. 1890 · Porcelain" — optional details line */
  details?: string
  /** PNG/JPEG data URI (Satori cannot decode WebP, so convert before passing), at the size it is drawn: up to 500×430 */
  image?: { src: string; width: number; height: number }
  /** Bottom-right, e.g. the shop's domain */
  footnote?: string
}

let fontPromise: Promise<Buffer> | null = null

/** OFL-licensed serif with Cyrillic — see assets/fonts/LICENSE-LiberationSerif.txt */
function loadFont() {
  fontPromise ??= readFile(join(process.cwd(), 'assets/fonts/LiberationSerif-Regular.ttf'))
  return fontPromise
}

/** 1200×630 share card: the piece standing on the shop's shelf, its name and a large price beside it. */
export async function renderProductOgImage(data: ProductOgData) {
  const font = await loadFont()
  // Without a piece the words are the picture
  const nameSize = !data.image ? 118 : data.name.length > 70 ? 44 : data.name.length > 40 ? 52 : 66

  return new ImageResponse(
    (
      <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', background: SKY, color: INK, fontFamily: 'Serif' }}>
        <div style={{ display: 'flex', height: 514, padding: '0 64px' }}>
          {data.image && (
            <div style={{ display: 'flex', position: 'relative', width: 500, marginRight: 60, alignItems: 'flex-end', justifyContent: 'center' }}>
              <div style={{ position: 'absolute', left: (500 - data.image.width) / 2, bottom: -14, width: data.image.width, height: 28, background: 'radial-gradient(ellipse at center, rgba(19,33,77,.45), rgba(19,33,77,0) 70%)' }} />
              {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders plain <img> */}
              <img src={data.image.src} width={data.image.width} height={data.image.height} alt="" />
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between', padding: '64px 0 30px' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', fontSize: nameSize, lineHeight: 1.08, paddingBottom: nameSize * 0.14, maxHeight: nameSize * (1.08 * (data.image ? 5 : 3) + 0.14), overflow: 'hidden', color: data.image ? INK : COBALT }}>
                {data.name}
              </div>
              {data.details && <div style={{ display: 'flex', marginTop: 14, fontSize: 27, color: MUTED }}>{data.details}</div>}
            </div>
            {data.price && <div style={{ display: 'flex', fontSize: 112, lineHeight: 1, color: COBALT }}>{data.price}</div>}
          </div>
        </div>
        <div style={{ height: 13, borderTop: `8px solid ${COBALT}`, borderBottom: `2px solid ${COBALT}` }} />
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'space-between', padding: '0 64px', fontSize: 38 }}>
          <span>VintagEmpire</span>
          {data.footnote && <span style={{ fontSize: 25, color: MUTED }}>{data.footnote}</span>}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: [{ name: 'Serif', data: font, style: 'normal', weight: 400 }] }
  )
}

/** Share card for pages without their own picture */
export async function renderBrandOgImage(data: { title: string; footnote?: string }) {
  return renderProductOgImage({ name: data.title, price: '', footnote: data.footnote })
}
