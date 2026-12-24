import data from './cutouts.json'

const sizes = new Map(Object.entries(data as Record<string, number[] | null>))

/** The piece cut out of its photo (made by scripts/cutouts.mjs). Undefined when there is none: show the photo itself. */
export function cutout(photo: string | undefined) {
  const id = photo?.split('/').pop()?.split('.')[0] ?? ''
  const size = sizes.get(id)
  return size ? { src: `/cutouts/${id}.webp`, ratio: size[0] / size[1] } : undefined
}
