'use client'
// The only client code of the hero animation: pauses it while it is off screen or the tab is
// hidden by toggling data-paused on the nearest .flow (CSS then sets animation-play-state).
import { useEffect, useRef } from 'react'

export function FlowPause() {
  const marker = useRef<HTMLSpanElement | null>(null)
  useEffect(() => {
    const root = marker.current?.closest<HTMLElement>('.flow')
    if (!root) return
    let visible = true
    const apply = () => {
      root.dataset.paused = !visible || document.hidden ? 'true' : 'false'
    }
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver((entries) => {
            for (const entry of entries) visible = entry.isIntersecting
            apply()
          })
    observer?.observe(root)
    document.addEventListener('visibilitychange', apply)
    apply()
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', apply)
    }
  }, [])
  return <span ref={marker} hidden />
}
