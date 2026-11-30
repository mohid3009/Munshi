'use client'
// Voice input wired to the chat composer (ADR-017): consent gate, stop rules
// (click, Esc, 60 s cap, silence), elapsed time, errors, and the append rule.
// Nothing is ever sent automatically and typed text is never cleared.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useApp } from '../app/AppContext'
import { screenToPath } from '../app/routes'
import {
  SilenceDetector,
  appendTranscript,
  errorKind,
  needsConsent,
  stopReason,
  type VoiceEngine,
  type VoiceErrorKind,
} from '../voice/voiceLogic'
import { useVoiceInput } from './useVoiceInput'

export type VoicePhase = 'idle' | 'consent' | 'starting' | 'listening' | 'transcribing'

interface Options {
  value: string
  onChange: (value: string) => void
  inputRef: React.RefObject<HTMLTextAreaElement | null>
}

export function useVoiceComposer({ value, onChange, inputRef }: Options) {
  const { lang, health, settings, updateSettings, state } = useApp()
  const [consentOpen, setConsentOpen] = useState(false)
  const [error, setError] = useState<VoiceErrorKind | null>(null)
  const [elapsedMs, setElapsedMs] = useState(0)
  /** Announced once each through a polite live region. */
  const [note, setNote] = useState<'' | 'listening' | 'added'>('')

  const valueRef = useRef(value)
  valueRef.current = value
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const voice = useVoiceInput({
    lang,
    flowApiAvailable: health.wisprApi,
    onResult: (text) => {
      const next = appendTranscript(valueRef.current, text)
      valueRef.current = next
      onChangeRef.current(next)
      setNote('added')
      requestAnimationFrame(() => inputRef.current?.focus())
    },
    onError: (e) => {
      setNote('')
      setError(errorKind(e,typeof navigator === 'undefined' ? true : navigator.onLine))
    },
  })
  const { listening, starting, transcribing, engine, getLevel } = voice

  const phase: VoicePhase = consentOpen ? 'consent' : starting ? 'starting' : listening ? 'listening' : transcribing ? 'transcribing' : 'idle'

  // Elapsed clock, silence and 60 s cap, polled while listening.
  const stopRef = useRef(voice.stop)
  stopRef.current = voice.stop
  useEffect(() => {
    if (!listening) return
    setNote('listening')
    setElapsedMs(0)
    const startedAt = Date.now()
    const silence = new SilenceDetector()
    const timer = setInterval(() => {
      const now = Date.now()
      const level = getLevel()
      const silent = level === null ? false : silence.update(level, now)
      const elapsed = now - startedAt
      setElapsedMs(elapsed)
      if (stopReason(elapsed, silent) !== null) stopRef.current()
    }, 100)
    return () => clearInterval(timer)
  }, [listening, getLevel])

  // Leaving the page (a new URL: Back, Forward, Preview, another complaint) releases the microphone.
  const page = screenToPath(state.screen, state.session, state.errorFrom)
  const cancelRef = useRef(voice.cancel)
  cancelRef.current = voice.cancel
  const lastPage = useRef(page)
  useEffect(() => {
    if (lastPage.current === page) return
    lastPage.current = page
    cancelRef.current()
    setConsentOpen(false)
  }, [page])

  // Esc ends the recording (and keeps what was said).
  useEffect(() => {
    if (!listening) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') stopRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [listening])

  const begin = useCallback(() => {
    setError(null)
    setNote('')
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setError('offline')
      return
    }
    voice.start()
  }, [voice])

  const toggle = useCallback(() => {
    if (listening) return voice.stop()
    if (starting) return voice.cancel()
    if (transcribing) return
    if (needsConsent(engine ?? 'none', settings.voiceConsent)) {
      setError(null)
      setConsentOpen(true)
      return
    }
    begin()
  }, [listening, starting, transcribing, engine, settings.voiceConsent, voice, begin])

  const allow = useCallback(() => {
    updateSettings({ voiceConsent: true })
    setConsentOpen(false)
    begin()
  }, [updateSettings, begin])

  const decline = useCallback(() => {
    setConsentOpen(false)
    requestAnimationFrame(() => inputRef.current?.focus())
  }, [inputRef])

  return {
    available: engine !== null && engine !== 'none',
    /** false until the browser and /api/health have both been read. */
    ready: engine !== null && health.loaded,
    engine: engine as VoiceEngine | null,
    phase,
    elapsedMs,
    error,
    note,
    toggle,
    allow,
    decline,
    getLevel,
    /** Browser engine has no level meter, so the wave breathes instead. */
    hasLevel: engine === 'flow',
  }
}

export type VoiceComposer = ReturnType<typeof useVoiceComposer>
