'use client'
// Voice input orchestration (FR-7..FR-9, ADR-001).
// Sources: browser Web Speech (default), Wispr Flow app typing (needs no code,
// only a focused box), or the optional Flow Voice API when /api/health says a
// key is configured. FR-8's 1500 ms debounce lives in the workspace, which owns
// the text box; this hook only manages the microphone sessions.
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Locales } from '../i18n'
import { WebSpeechInput, isWebSpeechSupported } from '../voice/webSpeech'
import type { VoiceError, VoiceSource } from '../voice/types'

/** PRD FR-8: process 1500 ms after the last change (Flow types in bursts). */
export const DEBOUNCE_MS = 1500

/** FR-9: each request carries an id; the caller pairs it with an AbortController. */
export function makeRequestId(): string {
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

export interface UseVoiceInputOptions {
  lang: Locales
  onResult: (text: string) => void
  onError: (error: VoiceError) => void
  /** Whether /api/health reported a configured Wispr Flow API key. */
  flowApiAvailable?: boolean
}

export interface UseVoiceInputResult {
  listening: boolean
  start: () => void
  stop: () => void
  source: VoiceSource | null
  browserSupported: boolean
}

export function useVoiceInput(options: UseVoiceInputOptions): UseVoiceInputResult {
  const { lang, onResult, onError, flowApiAvailable = false } = options
  const [listening, setListening] = useState(false)
  const inputRef = useRef<WebSpeechInput | null>(null)
  const recorderRef = useRef<import('../voice/flowApi').FlowApiRecorder | null>(null)
  const startToken = useRef(0)
  const [browserSupported, setBrowserSupported] = useState(true)

  useEffect(() => {
    setBrowserSupported(isWebSpeechSupported())
  }, [])

  const stop = useCallback(() => {
    startToken.current += 1 // cancels a Flow recorder still being imported
    inputRef.current?.stop()
    inputRef.current = null
    recorderRef.current?.stop().catch(() => {}) // releases the microphone
    recorderRef.current = null
    setListening(false)
  }, [])

  const start = useCallback(() => {
    stop()
    if (isWebSpeechSupported()) {
      const input = new WebSpeechInput(lang)
      input.onResult = onResult
      input.onError = onError
      inputRef.current = input
      setListening(true)
      void input.start()
      return
    }
    if (flowApiAvailable) {
      // Lazy import keeps the AudioContext code out of the initial bundle.
      const token = startToken.current
      void import('../voice/flowApi').then(({ FlowApiRecorder }) => {
        if (token !== startToken.current) return // stopped or unmounted meanwhile
        const recorder = new FlowApiRecorder()
        recorderRef.current = recorder
        setListening(true)
        recorder.start().catch(() => {
          setListening(false)
          onError({ code: 'denied' })
        })
      })
      return
    }
    onError({ code: 'unsupported' })
  }, [lang, onResult, onError, flowApiAvailable, stop])

  useEffect(() => stop, [stop])

  const source: VoiceSource | null = !listening
    ? null
    : inputRef.current !== null
      ? 'browser'
      : recorderRef.current !== null
        ? 'flowApi'
        : 'flowApp'

  return { listening, start, stop, source, browserSupported }
}
