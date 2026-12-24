import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

export const OG_SIZE = { width: 1200, height: 630 }

// The storefront's brand band (globals.css, .band-brand)
const GREEN = '#0F442E'
const MUSTARD = '#F2BC3B'
const MUTED = '#CFE0D6'

export interface ProductOgData {
  name: string
  price: string
  /** e.g. "ca. 1890 · Porcelain" — optional details line */
  details?: string
  /** PNG/JPEG data URI (Satori cannot decode WebP, so convert before passing) */
  image?: string
  /** Bottom-right, e.g. the shop's domain */
  footnote?: string
}

let fontPromise: Promise<Buffer> | null = null

/** OFL-licensed serif with Cyrillic — see assets/fonts/LICENSE-LiberationSerif.txt */
function loadFont() {
  fontPromise ??= readFile(join(process.cwd(), 'assets/fonts/LiberationSerif-Regular.ttf'))
  return fontPromise
}

/** 1200×630 share card: the photo on the left, the name and a large price on green. */
export async function renderProductOgImage(data: ProductOgData) {
  const font = await loadFont()
  // Without a photo the words are the picture
  const nameSize = !data.image ? 118 : data.name.length > 70 ? 46 : data.name.length > 40 ? 54 : 68

  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: GREEN, color: '#FFFFFF', fontFamily: 'Serif' }}>
        {data.image && (
          // eslint-disable-next-line @next/next/no-img-element -- Satori renders plain <img>
          <img src={data.image} width={500} height={630} style={{ objectFit: 'cover', width: 500, height: 630 }} alt="" />
        )}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '60px 64px 54px', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: nameSize, lineHeight: 1.08, paddingBottom: nameSize * 0.14, maxHeight: nameSize * (1.08 * 5 + 0.14), overflow: 'hidden' }}>
              {data.name}
            </div>
            {data.details && <div style={{ display: 'flex', marginTop: 20, fontSize: 28, color: MUTED }}>{data.details}</div>}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {data.price && <div style={{ display: 'flex', fontSize: 104, lineHeight: 1, color: MUSTARD }}>{data.price}</div>}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 30, fontSize: 30 }}>
              <span>VintagEmpire</span>
              {data.footnote && <span style={{ fontSize: 24, color: MUTED }}>{data.footnote}</span>}
            </div>
          </div>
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
