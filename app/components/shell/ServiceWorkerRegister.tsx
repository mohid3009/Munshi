'use client'

import { useEffect } from 'react'

/** Registers /sw.js (production only) and makes sure the manifest is linked. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!document.querySelector('link[rel="manifest"]')) {
      const link = document.createElement('link')
      link.rel = 'manifest'
      link.href = '/manifest.webmanifest'
      document.head.appendChild(link)
    }
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Offline shell is a bonus; the app works without it.
      })
    }
  }, [])
  return null
}
