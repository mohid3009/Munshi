'use client'
// Voice input sessions for the composer (ADR-017, amends ADR-001/010).
// Engine order: Wispr Flow API when /api/health reports a key, else the free
// browser Web Speech engine, else none. This hook only manages the microphone
// session and hands back text; the composer decides what to do with it.
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Locales } from '../i18n'
import { WebSpeechInput, isWebSpeechSupported } from '../voice/webSpeech'
import { FlowApiRecorder, transcribeViaFlowApi } from '../voice/flowApi'
import { FLOW_DICTIONARY_WORDS } from '../voice/dictionary'
import { chooseEngine, languagesFor, type VoiceEngine } from '../voice/voiceLogic'
import type { VoiceError, VoiceSource } from '../voice/types'

/** PRD FR-8: process 1500 ms after the last change (Flow types in bursts). Kept for the dormant flow. */
export const DEBOUNCE_MS = 1500
/** Client-side cap on one transcription request. */
export const TRANSCRIBE_TIMEOUT_MS = 20_000

/** FR-9: each request carries an id; the caller pairs it with an AbortController. */
export function makeRequestId(): string {
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

export interface UseVoiceInputOptions {
  lang: Locales
  onResult: (text: string, meta?: { detectedLanguage?: string }) => void
  onError: (error: VoiceError) => void
  /** Whether /api/health reported a configured Wispr Flow API key. */
  flowApiAvailable?: boolean
}

export interface UseVoiceInputResult {
  /** Microphone is open and recording. */
  listening: boolean
  /** Waiting for the microphone permission or the recorder to open. */
  starting: boolean
  /** Audio sent, waiting for the text (Flow only). */
  transcribing: boolean
  start: () => void
  /** Finish: Flow sends the audio for transcription; the browser engine delivers its last words. */
  stop: () => void
  /** Discard everything, no result. */
  cancel: () => void
  source: VoiceSource | null
  /** null until the browser has been checked (server render and first paint). */
  engine: VoiceEngine | null
  browserSupported: boolean
  /** Live input level 0..1, or null when the engine has no level (browser speech). */
  getLevel: () => number | null
}

export function useVoiceInput(options: UseVoiceInputOptions): UseVoiceInputResult {
  const { flowApiAvailable = false } = options
  const [listening, setListening] = useState(false)
  const [starting, setStarting] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [browserSupported, setBrowserSupported] = useState(false)
  const [checked, setChecked] = useState(false)
  const inputRef = useRef<WebSpeechInput | null>(null)
  const recorderRef = useRef<FlowApiRecorder | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const startToken = useRef(0)
  const latest = useRef(options)
  latest.current = options

  useEffect(() => {
    setBrowserSupported(isWebSpeechSupported())
    setChecked(true)
  }, [])

  const engine = checked ? chooseEngine(flowApiAvailable, browserSupported) : null

  const cancel = useCallback(() => {
    startToken.current += 1 // a recorder still being opened will close itself
    inputRef.current?.abort()
    inputRef.current = null
    abortRef.current?.abort()
    abortRef.current = null
    recorderRef.current?.stop().catch(() => {}) // releases the microphone
    recorderRef.current = null
    setListening(false)
    setStarting(false)
    setTranscribing(false)
  }, [])

  const finishFlow = useCallback(async (recorder: FlowApiRecorder) => {
    const controller = new AbortController()
    abortRef.current = controller
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, TRANSCRIBE_TIMEOUT_MS)
    try {
      const audioBase64 = await recorder.stop()
      const result = await transcribeViaFlowApi({
        audioBase64,
        languages: languagesFor(latest.current.lang),
        dictionaryContext: [...FLOW_DICTIONARY_WORDS],
        signal: controller.signal,
      })
      if (controller.signal.aborted && !timedOut) return // cancelled meanwhile
      if (result.text.trim() === '') latest.current.onError({ code: 'empty' })
      else latest.current.onResult(result.text, { detectedLanguage: result.detectedLanguage })
    } catch (error) {
      if (controller.signal.aborted && !timedOut) return
      if (timedOut) latest.current.onError({ code: 'timeout' })
      else if (typeof error === 'object' && error !== null && 'code' in error) latest.current.onError(error as VoiceError)
      else latest.current.onError({ code: 'network' })
    } finally {
      clearTimeout(timer)
      if (abortRef.current === controller) {
        abortRef.current = null
        setTranscribing(false)
      }
    }
  }, [])

  const stop = useCallback(() => {
    const input = inputRef.current
    if (input) {
      input.stop()
      inputRef.current = null
      setListening(false)
      return
    }
    const recorder = recorderRef.current
    if (recorder) {
      recorderRef.current = null
      setListening(false)
      setTranscribing(true)
      void finishFlow(recorder)
      return
    }
    startToken.current += 1 // stopped while the microphone was still opening
    setStarting(false)
  }, [finishFlow])

  const start = useCallback(() => {
    cancel()
    const { lang, onResult, onError } = latest.current
    if (engine === 'flow') {
      const token = startToken.current
      setStarting(true)
      void (async () => {
        if (token !== startToken.current) return
        const recorder = new FlowApiRecorder()
        try {
          await recorder.start()
        } catch (error) {
          if (token !== startToken.current) return
          setStarting(false)
          onError(typeof error === 'object' && error !== null && 'code' in error ? (error as VoiceError) : { code: 'unsupported' })
          return
        }
        if (token !== startToken.current) {
          recorder.stop().catch(() => {}) // cancelled while the permission prompt was open
          return
        }
        recorderRef.current = recorder
        setStarting(false)
        setListening(true)
      })()
      return
    }
    if (engine === 'browser') {
      const input = new WebSpeechInput(lang)
      input.onResult = (text) => latest.current.onResult(text)
      input.onError = (error) => {
        cancel()
        latest.current.onError(error)
      }
      inputRef.current = input
      setListening(true)
      void input.start()
      return
    }
    onError({ code: 'unsupported' })
  }, [engine, cancel])

  useEffect(() => cancel, [cancel])

  const getLevel = useCallback((): number | null => {
    const recorder = recorderRef.current
    return recorder ? recorder.getLevel() : null
  }, [])

  const source: VoiceSource | null = !listening ? null : inputRef.current !== null ? 'browser' : 'flowApi'

  return { listening, starting, transcribing, start, stop, cancel, source, engine, browserSupported, getLevel }
}
