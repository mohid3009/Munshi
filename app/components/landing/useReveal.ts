'use client'
// Scroll reveal helper (landing design system, motion rules): sections rise
// 32px and fade in over 700ms on the base curve, once. IntersectionObserver
// only; reduced motion shows the final state immediately.
import { useEffect, useRef, useState } from 'react'

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function useReveal<T extends HTMLElement>(threshold = 0.15) {
  const ref = useRef<T | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true)
            observer.disconnect()
          }
        }
      },
      { threshold, rootMargin: '0px 0px -8% 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [threshold])

  return { ref, visible }
}

/**
 * One observer for the whole landing: every [data-reveal] element inside `root` gets
 * data-in="true" the first time it is about 10% in view, then stops being watched.
 * Reduced motion (or no IntersectionObserver) shows everything at once.
 */
export function useRevealAll(root: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const nodes = Array.from(root.current?.querySelectorAll<HTMLElement>('[data-reveal]') ?? [])
    if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) {
      for (const node of nodes) node.dataset.in = 'true'
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          ;(entry.target as HTMLElement).dataset.in = 'true'
          observer.unobserve(entry.target)
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -6% 0px' },
    )
    for (const node of nodes) observer.observe(node)
    return () => observer.disconnect()
  }, [root])
}
