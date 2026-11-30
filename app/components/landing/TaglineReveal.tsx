'use client'
// Tagline reveal (landing-page-design B11): large type, at least two lines. Every word starts
// muted (30% opacity) and activates on its own, in reading order, as it crosses a trigger line
// about a third of the way up the viewport. One IntersectionObserver watches the words (no scroll
// listener). Each word reveals once. Reduced motion shows the final text at once.
import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from './useReveal'

export function TaglineReveal({ lines }: { lines: [string, string] }) {
  const root = useRef<HTMLParagraphElement | null>(null)

  useEffect(() => {
    const words = Array.from(root.current?.querySelectorAll<HTMLElement>('.tagline-word') ?? [])
    if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) {
      for (const word of words) word.dataset.on = 'true'
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          ;(entry.target as HTMLElement).dataset.on = 'true'
          observer.unobserve(entry.target)
        }
      },
      // The bottom 35% of the viewport is outside the trigger line.
      { rootMargin: '0px 0px -35% 0px' },
    )
    for (const word of words) observer.observe(word)
    return () => observer.disconnect()
  }, [])

  return (
    <p ref={root} className="heading-2 lp-measure mx-auto text-center">
      {lines.map((line, lineNo) => (
        <span key={lineNo} className="block">
          {line.split(' ').map((word, i) => (
            <span
              key={i}
              className="tagline-word me-2 inline-block"
              data-on="false"
              // Words on one line cross the trigger together; step them in reading order (60 ms).
              style={{ transitionDelay: `${Math.min(i * 60, 360)}ms` }}
            >
              {word}
            </span>
          ))}
        </span>
      ))}
    </p>
  )
}
