// Browser Web Speech adapter (ADR-001, default in-app mic; free, no key).
// Works for any evaluator with no setup. All window access is guarded for SSR.
import type { VoiceError, VoiceInput } from './types'

// Minimal structural types: lib.dom may or may not ship SpeechRecognition.
interface SRAlternative {
  transcript: string
}
interface SRResult {
  isFinal: boolean
  length: number
  [index: number]: SRAlternative
}
interface SREvent {
  resultIndex: number
  results: { length: number; [index: number]: SRResult }
}
interface SRInstance {
  lang: string
  continuous: boolean
  interimResults: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: ((event: SREvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
}
type SRCtor = new () => SRInstance

function recognitionCtor(): SRCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: SRCtor
    webkitSpeechRecognition?: SRCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function isWebSpeechSupported(): boolean {
  return recognitionCtor() !== null
}

/** UI language → BCP-47 recognition locale (FR-1). */
export function localeFor(lang: string): string {
  switch (lang) {
    case 'hi':
      return 'hi-IN'
    case 'ta':
      return 'ta-IN'
    default:
      return 'en-IN'
  }
}

function mapError(code: string): VoiceError {
  if (code === 'not-allowed' || code === 'service-not-allowed') return { code: 'denied' }
  if (code === 'audio-capture') return { code: 'nomic' }
  if (code === 'no-speech' || code === 'aborted') return { code: 'empty' }
  return { code: 'network', message: code }
}

export class WebSpeechInput implements VoiceInput {
  readonly source = 'browser' as const
  onResult: (text: string) => void = () => {}
  onError: (error: VoiceError) => void = () => {}
  private recognition: SRInstance | null = null
  private listening = false

  constructor(private readonly lang: string) {}

  get supported(): boolean {
    return isWebSpeechSupported()
  }

  async start(): Promise<void> {
    const Ctor = recognitionCtor()
    if (!Ctor) {
      this.onError({ code: 'unsupported' })
      return
    }
    if (this.recognition) this.recognition.abort()
    const recognition = new Ctor()
    recognition.lang = localeFor(this.lang)
    recognition.continuous = true
    recognition.interimResults = true
    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i]
        if (result?.isFinal) {
          const text = result[0]?.transcript?.trim()
          if (text) this.onResult(text)
        }
      }
    }
    recognition.onerror = (event) => {
      this.onError(mapError(event.error))
    }
    // Chrome ends the session on silence; restart while the user is still listening.
    recognition.onend = () => {
      if (this.listening) {
        try {
          recognition.start()
        } catch {
          this.listening = false
        }
      }
    }
    this.recognition = recognition
    this.listening = true
    try {
      recognition.start()
    } catch {
      this.listening = false
      this.onError({ code: 'unsupported', message: 'start failed' })
    }
  }

  stop(): void {
    this.listening = false
    this.recognition?.stop() // lets the last words arrive as a final result
    this.recognition = null
  }

  /** Drop the session and any pending words (unmount, cancel). */
  abort(): void {
    this.listening = false
    this.recognition?.abort()
    this.recognition = null
  }
}
