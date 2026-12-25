/* eslint-disable security/detect-non-literal-fs-filename, security/detect-object-injection -- run by hand, over the shop's own photos */
// Cuts new pieces out of their main photos for the shop's shelves. Needs a Mac with Xcode: npm run cutouts
// Look at the new files in public/cutouts afterwards. If one came out badly, set it to null in src/lib/cutouts.json
// and delete the file: the shop then shows the photo itself. A piece cut by hand, or out of another of its photos, can be
// saved under the main photo's name, with its size in cutouts.json.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, parse } from 'node:path'
import sharp from 'sharp'

const SIZES = 'src/lib/cutouts.json'
const sizes = existsSync(SIZES) ? JSON.parse(readFileSync(SIZES, 'utf8')) : {}
const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: apikey } = process.env

const response = await fetch(`${url}/rest/v1/products?select=images&is_available=eq.true`, { headers: { apikey } })
if (!response.ok) throw new Error(`Products: HTTP ${response.status}`)
const photos = (await response.json()).map((product) => product.images?.[0]).filter((photo) => photo && !parse(photo).name.startsWith('cutout-') && !(parse(photo).name in sizes))
console.log(`${photos.length} new photos`)

const tmp = mkdtempSync(join(tmpdir(), 'cutouts-'))
const pieces = await Promise.all(
  photos.map(async (photo) => {
    const { name, base } = parse(photo)
    const file = await fetch(photo)
    if (!file.ok) throw new Error(`${photo}: HTTP ${file.status}`)
    writeFileSync(join(tmp, base), Buffer.from(await file.arrayBuffer()))
    return { name, photo: join(tmp, base), png: join(tmp, `${name}.png`) }
  })
)
if (pieces.length) execFileSync('swift', ['scripts/cutouts.swift', ...pieces.flatMap(({ photo, png }) => [photo, png])], { stdio: 'inherit' })

// The mask leaves a hairline of the photo's background around a piece: pull the edge in by about a pixel and soften it
async function cleanEdge(png) {
  const { data, info: raw } = await sharp(png)
    .resize(1000, 1000, { fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const pad = 4 // empty space around the piece, so that its outermost points are softened too
  const wide = { width: raw.width + 2 * pad, height: raw.height + 2 * pad, channels: 1 }
  const mask = Buffer.alloc(wide.width * wide.height)
  for (let y = 0; y < raw.height; y++) {
    for (let x = 0; x < raw.width; x++) mask[(y + pad) * wide.width + x + pad] = data[(y * raw.width + x) * 4 + 3]
  }
  const soft = await sharp(mask, { raw: wide }).blur(1.6).extractChannel(0).raw().toBuffer()
  for (let y = 0; y < raw.height; y++) {
    for (let x = 0; x < raw.width; x++) {
      const alpha = (y * raw.width + x) * 4 + 3
      const pulledIn = (soft[(y + pad) * wide.width + x + pad] - 140) / 115
      data[alpha] = Math.min(data[alpha], Math.max(0, pulledIn) * 255)
    }
  }
  return sharp(data, { raw })
}

mkdirSync('public/cutouts', { recursive: true })
await Promise.all(
  pieces.map(async ({ name, png }) => {
    if (!existsSync(png)) return void (sizes[name] = null)
    const { width, height } = await (await cleanEdge(png)).webp({ quality: 80, alphaQuality: 90 }).toFile(`public/cutouts/${name}.webp`)
    sizes[name] = [width, height]
  })
)
const rows = Object.keys(sizes).sort().map((name) => `  ${JSON.stringify(name)}: ${JSON.stringify(sizes[name])}`)
writeFileSync(SIZES, `{\n${rows.join(',\n')}\n}\n`)
