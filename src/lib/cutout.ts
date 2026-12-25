import data from './cutouts.json'

const sizes = new Map(Object.entries(data as Record<string, number[] | null>))

/**
 * The piece without its photo's background: uploaded that way (api/admin/upload writes its size into the file's name) or
 * cut out by scripts/cutouts.mjs. Undefined when there is none: show the photo itself.
 */
export function cutout(photo: string | undefined) {
  const id = photo?.split('/').pop()?.split('.')[0] ?? ''
  const uploaded = /^cutout-(\d+)x(\d+)-/.exec(id)
  if (photo && uploaded) return { src: photo, ratio: Number(uploaded[1]) / Number(uploaded[2]) }
  const size = sizes.get(id)
  return size ? { src: `/cutouts/${id}.webp`, ratio: size[0] / size[1] } : undefined
}
