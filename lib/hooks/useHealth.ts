'use client'
// /api/health reader (ADR-005): which keys exist, and is the Wispr Flow API
// configured. Also tracks online/offline for the ER-10 banner.
import { useEffect, useState } from 'react'

export interface Health {
  llm: boolean
  llmProvider: string
  wisprApi: boolean
  defaultUiLang: string
  loaded: boolean
}

const INITIAL: Health = {
  llm: false,
  llmProvider: 'gemini',
  wisprApi: false,
  defaultUiLang: 'hi',
  loaded: false,
}

export function useHealth(): Health {
  const [health, setHealth] = useState<Health>(INITIAL)

  useEffect(() => {
    let cancelled = false
    fetch('/api/health')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { llm?: boolean; llmProvider?: string; wisprApi?: boolean; defaultUiLang?: string } | null) => {
        if (cancelled || data === null) return
        setHealth({
          llm: data.llm === true,
          llmProvider: typeof data.llmProvider === 'string' ? data.llmProvider : 'gemini',
          wisprApi: data.wisprApi === true,
          defaultUiLang: typeof data.defaultUiLang === 'string' ? data.defaultUiLang : 'hi',
          loaded: true,
        })
      })
      .catch(() => {
        // Health unreachable (offline): defaults hold, the offline banner shows.
      })
    return () => {
      cancelled = true
    }
  }, [])

  return health
}
