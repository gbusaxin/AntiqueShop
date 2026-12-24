/** The house mark: VE in a ring, inked round once on first paint (globals.css, .crest-draw). Decorative. */
export function Crest({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true" className="crest-draw shrink-0 text-gold">
      <g transform="rotate(-90 60 60)" strokeWidth={6}>
        <circle cx="60" cy="60" r="56" pathLength={1} className="crest-line" />
      </g>
      <text x="59" y="77" textAnchor="middle" className="crest-ink" style={{ fontSize: 50, fontWeight: 800, letterSpacing: '-0.05em' }}>
        VE
      </text>
    </svg>
  )
}
