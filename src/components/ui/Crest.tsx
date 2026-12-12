import { useId } from 'react'

interface CrestProps {
  /** Rendered size in CSS pixels; keeps the rules at one device-independent pixel */
  size: number
  /** Words set round the seal (the footer); the small header crest has none */
  legend?: string
  /** Ink the rings round on first paint (globals.css, .crest-draw) */
  draw?: boolean
  className?: string
}

/** The house seal: a double-ruled ring round an italic VE monogram, in brass. Decorative. */
export function Crest({ size, legend, draw = false, className = '' }: CrestProps) {
  const ringId = useId()
  const stroke = 120 / size
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      aria-hidden="true"
      className={`shrink-0 text-brass ${draw ? 'crest-draw' : ''} ${className}`}
    >
      {/* Rotated so the pen starts at the top */}
      <g transform="rotate(-90 60 60)" strokeWidth={stroke}>
        <circle cx="60" cy="60" r="58" pathLength={1} className="crest-line" />
        <circle cx="60" cy="60" r={legend ? 55 : 53} pathLength={1} className="crest-line" />
        {legend && <circle cx="60" cy="60" r="39" pathLength={1} className="crest-line" />}
      </g>
      {legend && (
        <>
          <path id={ringId} d="M60 13.5a46.5 46.5 0 1 1 0 93a46.5 46.5 0 1 1 0-93" fill="none" />
          <text className="crest-ink font-display" style={{ fontSize: 10.5, fontVariantCaps: 'all-small-caps', letterSpacing: '0.12em' }}>
            <textPath href={`#${ringId}`} textLength={284} lengthAdjust="spacing">
              {legend}
            </textPath>
          </text>
        </>
      )}
      <text
        x="60"
        y={legend ? 71 : 74}
        textAnchor="middle"
        className="crest-ink font-display italic"
        style={{ fontSize: legend ? 34 : 46, letterSpacing: '-0.06em' }}
      >
        VE
      </text>
    </svg>
  )
}
