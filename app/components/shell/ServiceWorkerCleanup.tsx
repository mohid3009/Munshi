'use client'

import { useEffect } from 'react'

/**
 * Munshi is a website, not a PWA. Removes any worker and cache an earlier build left
 * in this browser, so visitors never see a stale offline shell.
 */
export function ServiceWorkerCleanup() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => regs.forEach((reg) => void reg.unregister()))
      .catch(() => {})
    if ('caches' in window) {
      caches
        .keys()
        .then((names) => names.filter((n) => n.startsWith('munshi-')).forEach((n) => void caches.delete(n)))
        .catch(() => {})
    }
  }, [])
  return null
}
