'use client'

import { motion, useScroll, useSpring } from 'framer-motion'

/** 1px bronze reading-progress rule pinned to the very top of the viewport (no gradient). */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.3 })

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-px origin-left bg-gold/70"
    />
  )
}
