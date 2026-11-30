'use client'
// Calm topographic contour lines behind the hero. Paths are generated offline
// (scripts/gen-topo.mjs). Pauses CSS animation off-screen or in a hidden tab.
import { useEffect, useRef } from 'react'
import { TOPO_PATHS, TOPO_VIEWBOX } from './topoPaths'
import './topo.css'

export function TopoBackground() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    let onScreen = true
    const sync = () => el.setAttribute('data-paused', String(!onScreen || document.hidden))
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting
      sync()
    })
    io.observe(el)
    document.addEventListener('visibilitychange', sync)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])
  return (
    <div ref={ref} className="topo" aria-hidden="true">
      {TOPO_PATHS.map((d, i) => (
        <svg key={i} viewBox={TOPO_VIEWBOX} preserveAspectRatio="xMidYMid slice" focusable="false">
          <path d={d} />
        </svg>
      ))}
    </div>
  )
}
