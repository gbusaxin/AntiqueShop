import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

export const OG_SIZE = { width: 1200, height: 630 }

// The storefront's light palette (globals.css): bone paper, ink, racing green, brass only on the crest
const PAPER = '#F2EDE2'
const MAT = '#FAF7F0'
const INK = '#1B1A17'
const MUTED = '#5A554B'
const GREEN = '#1F3D2D'
const BRASS = '#7F6228'

export interface ProductOgData {
  name: string
  price: string
  /** e.g. "ca. 1890 · Porcelain" — optional details line */
  details?: string
  /** PNG/JPEG data URI (Satori cannot decode WebP, so convert before passing) */
  image?: string
  eyebrow: string
  /** Small caps line bottom-right, e.g. the shop's domain */
  footnote?: string
}

let fontsPromise: Promise<{ regular: Buffer; italic: Buffer }> | null = null

/** OFL-licensed serif with Cyrillic — see assets/fonts/LICENSE-LiberationSerif.txt */
function loadFonts() {
  fontsPromise ??= Promise.all([
    readFile(join(process.cwd(), 'assets/fonts/LiberationSerif-Regular.ttf')),
    readFile(join(process.cwd(), 'assets/fonts/LiberationSerif-Italic.ttf')),
  ]).then(([regular, italic]) => ({ regular, italic }))
  return fontsPromise
}

/** The shop's seal: two brass rings round an italic VE, as on the site (ui/Crest.tsx) */
function Crest({ size }: { size: number }) {
  return (
    <div style={{ display: 'flex', width: size, height: size, borderRadius: size, border: `2px solid ${BRASS}`, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ display: 'flex', width: size * 0.84, height: size * 0.84, borderRadius: size, border: `1px solid ${BRASS}`, alignItems: 'center', justifyContent: 'center', fontSize: size * 0.4, fontStyle: 'italic', color: BRASS }}>
        VE
      </div>
    </div>
  )
}

/** Branded 1200×630 share card: the piece as a plate in its mat + name, details and price, like a catalogue page. */
export async function renderProductOgImage(data: ProductOgData) {
  const { regular, italic } = await loadFonts()
  const nameSize = data.name.length > 70 ? 46 : data.name.length > 40 ? 54 : 64

  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: PAPER, fontFamily: 'Serif', position: 'relative' }}>
        {/* hairline frame */}
        <div style={{ position: 'absolute', top: 22, left: 22, right: 22, bottom: 22, border: `1px solid ${INK}26`, display: 'flex' }} />

        {/* the plate: a mat with a hairline window, the photo set inside it */}
        <div style={{ display: 'flex', width: 480, height: '100%', alignItems: 'center', justifyContent: 'center', paddingLeft: 70 }}>
          <div
            style={{
              display: 'flex',
              width: 390,
              height: 500,
              padding: 26,
              background: MAT,
              border: `1px solid ${INK}1F`,
              boxShadow: '0 24px 48px -30px rgba(27,26,23,0.45)',
            }}
          >
            <div style={{ display: 'flex', flex: 1, border: `1px solid ${INK}33`, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
              {data.image ? (
                // eslint-disable-next-line @next/next/no-img-element -- Satori renders plain <img>
                <img src={data.image} width={336} height={446} style={{ objectFit: 'cover', width: 336, height: 446 }} alt="" />
              ) : (
                <Crest size={190} />
              )}
            </div>
          </div>
        </div>

        {/* copy */}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '78px 80px 70px 70px', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: GREEN, fontSize: 20, letterSpacing: 5, textTransform: 'uppercase' }}>
              <div style={{ display: 'flex', width: 36, height: 1, background: GREEN }} />
              {data.eyebrow}
            </div>
            <div style={{ display: 'flex', marginTop: 34, fontSize: nameSize, lineHeight: 1.08, color: INK, maxHeight: nameSize * 1.08 * 4, overflow: 'hidden' }}>
              {data.name}
            </div>
            {data.details && (
              <div style={{ display: 'flex', marginTop: 22, fontSize: 26, fontStyle: 'italic', color: MUTED }}>{data.details}</div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <div style={{ display: 'flex', flex: 1, height: 1, background: `${INK}40` }} />
              {data.price && <div style={{ display: 'flex', fontSize: 50, color: GREEN }}>{data.price}</div>}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 26 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 30, color: INK }}>
                <Crest size={40} />
                <span>Vintag</span>
                <span style={{ fontStyle: 'italic', marginLeft: -12 }}>Empire</span>
              </div>
              {data.footnote && (
                <div style={{ display: 'flex', fontSize: 18, letterSpacing: 4, color: MUTED, textTransform: 'uppercase' }}>{data.footnote}</div>
              )}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: 'Serif', data: regular, style: 'normal', weight: 400 },
        { name: 'Serif', data: italic, style: 'italic', weight: 400 },
      ],
    }
  )
}

/** Share card for pages without their own picture: page title + the shop's crest on the plate */
export async function renderBrandOgImage(data: { title: string; eyebrow: string; footnote?: string }) {
  return renderProductOgImage({ name: data.title, eyebrow: data.eyebrow, price: '', footnote: data.footnote })
}
