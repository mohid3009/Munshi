'use client'

import { useEffect, useRef } from 'react'
import { BAR_COUNT, idleBar, smoothLevel } from '@/lib/voice/voiceLogic'
import './voice.css'

interface Props {
  /** Live level 0..1, or null for engines with no level (the bars then only breathe). */
  getLevel: () => number | null
}

/** 24 vertical bars. Each frame writes --lvl on every bar; CSS scales it with transform. Stops when unmounted. */
export function ListeningWave({ getLevel }: Props) {
  const bars = useRef<Array<HTMLSpanElement | null>>([])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const history = new Array<number>(BAR_COUNT).fill(0)
    let level = 0
    let lastPush = 0
    let frame = 0
    const tick = (now: number) => {
      level = smoothLevel(level, getLevel() ?? 0)
      if (now - lastPush > 70) {
        history.shift()
        history.push(level)
        lastPush = now
      }
      for (let i = 0; i < BAR_COUNT; i += 1) {
        bars.current[i]?.style.setProperty('--lvl', Math.max(idleBar(i, now), history[i]).toFixed(3))
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [getLevel])

  return (
    <span aria-hidden="true" className="vc-bars flex h-7 items-center gap-[3px]">
      {Array.from({ length: BAR_COUNT }, (_, i) => (
        <span
          key={i}
          ref={(el) => {
            bars.current[i] = el
          }}
          className="vc-bar block w-[3px] rounded-full bg-tertiary"
        />
      ))}
    </span>
  )
}
