import type { CSSProperties } from 'react'
import Image from 'next/image'
import { cutout } from '@/lib/cutout'

/** What stands on a `.stage`: the piece cut out of its photo or, where there is no cut-out, the photo itself in a frame. Its name is always in the text beside it. */
export function Piece({ photo, sizes, priority }: { photo: string | undefined; sizes: string; priority?: boolean }) {
  const piece = cutout(photo)
  const image = { fill: true, sizes, priority, fetchPriority: priority ? ('high' as const) : undefined }

  if (!piece) {
    return (
      <span className="absolute inset-x-[8%] bottom-0 top-[8%] bg-deep">
        {photo && <Image alt="" {...image} src={photo} className="object-cover" />}
      </span>
    )
  }
  return (
    <span className="piece" style={{ '--r': piece.ratio } as CSSProperties}>
      <Image alt="" {...image} src={piece.src} />
    </span>
  )
}
