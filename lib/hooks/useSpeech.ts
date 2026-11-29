'use client'
// Read-back via browser speechSynthesis (ADR-003): free, no key, no latency.
// Numbers arrive already spaced digit by digit from the read-back templates
// (FR-21); if no voice exists for the language the UI shows the ER-8 notice
// once and keeps replies as text.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Locales } from '../i18n'

const BCP47: Record<Locales, string> = {
  hi: 'hi-IN',
  en: 'en-IN',
  ta: 'ta-IN',
}

export function voicesFor(lang: Locales): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return []
  const wanted = BCP47[lang]
  const voices = window.speechSynthesis.getVoices()
  const exact = voices.filter((voice) => voice.lang.replace('_', '-') === wanted)
  if (exact.length > 0) return exact
  // Language-only match ('hi', 'ta') still counts.
  return voices.filter((voice) => voice.lang.startsWith(lang))
}

/** Plain stop the UI can bind to Esc (FR-11). */
export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
}

export interface UseSpeechResult {
  supported: boolean
  speaking: boolean
  /** Speak one reply in the UI language. No-ops when speechSynthesis is absent. */
  speak: (text: string) => void
  stop: () => void
}

export function useSpeech(lang: Locales): UseSpeechResult {
  const [supported, setSupported] = useState(true)
  const [speaking, setSpeaking] = useState(false)
  const voicesRef = useRef<SpeechSynthesisVoice[]>([])
  const voicesAtRef = useRef(0)

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSupported(false)
      return
    }
    const load = () => {
      voicesRef.current = voicesFor(lang)
      voicesAtRef.current = window.speechSynthesis.getVoices().length
    }
    load()
    // Chrome populates voices asynchronously.
    window.speechSynthesis.addEventListener('voiceschanged', load)
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', load)
      window.speechSynthesis.cancel()
    }
  }, [lang])

  const speak = useCallback(
    (text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
      const trimmed = text.trim()
      if (trimmed === '') return
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(trimmed)
      utterance.lang = BCP47[lang]
      if (voicesAtRef.current !== window.speechSynthesis.getVoices().length) {
        voicesRef.current = voicesFor(lang)
        voicesAtRef.current = window.speechSynthesis.getVoices().length
      }
      const voice = voicesRef.current[0]
      if (voice) utterance.voice = voice
      utterance.onstart = () => setSpeaking(true)
      utterance.onend = () => setSpeaking(false)
      utterance.onerror = () => setSpeaking(false)
      window.speechSynthesis.speak(utterance)
    },
    [lang],
  )

  const stop = useCallback(() => {
    stopSpeaking()
    setSpeaking(false)
  }, [])

  return useMemo(() => ({ supported, speaking, speak, stop }), [supported, speaking, speak, stop])
}
