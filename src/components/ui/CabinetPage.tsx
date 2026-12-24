import type { ReactNode } from 'react'
import { Piece } from './Piece'

interface CabinetPageProps {
  title: string
  /** The cut-out standing beside the text: its name in public/cutouts */
  piece?: string
  children: ReactNode
}

/** A page of one short form or message (sign-in, order placed, not found): one cabinet, the text on the left, a piece on its shelf. */
export function CabinetPage({ title, piece = '1b17cda5-0001-48a7-9978-2fdaf054a4e4', children }: CabinetPageProps) {
  return (
    <div className="band-sky flex min-h-svh flex-col pt-20">
      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-x-16 px-4 max-lg:grid-rows-[auto_minmax(16rem,1fr)] sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="max-w-md pt-6 max-lg:pb-10 md:pt-10 lg:self-center lg:py-16">
          <h1 className="heading-display paint mb-8 hyphens-auto break-words pb-[0.12em] text-5xl text-gold dark:text-foreground md:text-6xl">{title}</h1>
          {children}
        </div>
        <div className="stage set-down">
          <Piece photo={piece} sizes="(max-width: 1024px) 50vw, 40vw" priority />
        </div>
      </div>
      <div className="shelf" />
    </div>
  )
}
