// Pure logic behind the composer's voice input (ADR-017): engine choice, level
// shaping, stop conditions, consent gating, transcript appending, error kinds.
// No DOM, no React: everything here is unit-tested with plain values.
import type { VoiceError } from './types'

export type VoiceEngine = 'flow' | 'browser' | 'none'

export const MAX_RECORD_MS = 60_000
export const SILENCE_MS = 2500
/** Normalised level above which the room counts as "someone is speaking". */
export const SPEECH_LEVEL = 0.18
export const BAR_COUNT = 24
export const COMPOSER_MAX = 4000

/** Wispr Flow when the server has a key; else the free browser engine; else nothing. */
export function chooseEngine(flowApiAvailable: boolean, browserSupported: boolean): VoiceEngine {
  if (flowApiAvailable) return 'flow'
  return browserSupported ? 'browser' : 'none'
}

/** Audio leaves the device through our proxy only in Flow mode, so only Flow needs our consent step. */
export function needsConsent(engine: VoiceEngine, consent: boolean): boolean {
  return engine === 'flow' && !consent
}

/** Raw RMS (0..1) to a display level (0..1): speech sits around 0.02-0.2 RMS, so lift the low end. */
export function normaliseLevel(rms: number): number {
  if (!Number.isFinite(rms) || rms <= 0) return 0
  return Math.min(1, Math.sqrt(rms) * 1.6)
}

/** Fast attack, slow release, so bars jump with a syllable and fall gently. */
export function smoothLevel(prev: number, next: number, attack = 0.6, release = 0.15): number {
  const rate = next > prev ? attack : release
  return prev + (next - prev) * rate
}

/** Soft synthetic breathing for quiet rooms and for engines with no level (0.08..0.2). */
export function idleBar(index: number, nowMs: number): number {
  return 0.14 + 0.06 * Math.sin(nowMs / 700 + index * 0.55)
}

/** Stops after SILENCE_MS of quiet, but only once speech has been heard (no stop before the user starts). */
export class SilenceDetector {
  private heard = false
  private quietSince: number | null = null
  constructor(
    private readonly silenceMs = SILENCE_MS,
    private readonly threshold = SPEECH_LEVEL,
  ) {}

  /** Feed one reading; true when the silence window has passed. */
  update(level: number, nowMs: number): boolean {
    if (level >= this.threshold) {
      this.heard = true
      this.quietSince = null
      return false
    }
    if (!this.heard) return false
    if (this.quietSince === null) this.quietSince = nowMs
    return nowMs - this.quietSince >= this.silenceMs
  }
}

export type StopReason = 'cap' | 'silence'
export function stopReason(elapsedMs: number, silent: boolean, maxMs = MAX_RECORD_MS): StopReason | null {
  if (elapsedMs >= maxMs) return 'cap'
  return silent ? 'silence' : null
}

/** Append with one space; never drops or reorders existing text; respects the composer cap. */
export function appendTranscript(existing: string, transcript: string, max = COMPOSER_MAX): string {
  const add = transcript.trim()
  if (add === '') return existing
  const joined = existing === '' || /\s$/.test(existing) ? existing + add : `${existing} ${add}`
  return joined.length > max ? joined.slice(0, max) : joined
}

export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/** UI language plus English: Hindi and Tamil speakers mix English words. A single code would force that language. */
export function languagesFor(lang: string): string[] {
  return lang === 'en' ? ['en'] : [lang, 'en']
}

export type VoiceErrorKind =
  | 'denied'
  | 'noMic'
  | 'offline'
  | 'network'
  | 'timeout'
  | 'tooLarge'
  | 'keyNotSet'
  | 'upstream'
  | 'rateLimited'
  | 'empty'
  | 'unsupported'

export function errorKind(error: VoiceError, online = true): VoiceErrorKind {
  if (!online) return 'offline'
  switch (error.code) {
    case 'denied':
      return 'denied'
    case 'nomic':
      return 'noMic'
    case 'empty':
      return 'empty'
    case 'timeout':
      return 'timeout'
    case 'unsupported':
      return 'unsupported'
    case 'network':
      return 'network'
    case 'api':
      if (error.message === 'too_large') return 'tooLarge'
      if (error.message === 'key_not_set') return 'keyNotSet'
      if (error.message === 'rate_limited') return 'rateLimited'
      if (error.message === 'timeout') return 'timeout'
      if (error.message === 'network') return 'network'
      return 'upstream'
  }
}

/** getUserMedia failures: permission denied vs no device vs anything else. */
export function mapMediaError(error: unknown): VoiceError {
  const name = typeof error === 'object' && error !== null ? (error as { name?: string }).name : undefined
  if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') return { code: 'denied' }
  if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'DevicesNotFoundError') return { code: 'nomic' }
  return { code: 'unsupported', message: name }
}
