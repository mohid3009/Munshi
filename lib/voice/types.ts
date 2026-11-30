// One VoiceInput interface, three adapters (ADR-001).
// All adapters deliver plain text into the active box; everything downstream
// (command parser, /api/suggest, /api/fill) is identical for each.

export type VoiceSource = 'browser' | 'flowApp' | 'flowApi'

export interface VoiceError {
  code: 'denied' | 'unsupported' | 'network' | 'api' | 'nomic' | 'timeout' | 'empty'
  message?: string
}

export interface VoiceInput {
  start(): Promise<void>
  stop(): void
  onResult: (text: string) => void
  onError: (error: VoiceError) => void
  supported: boolean
  source: VoiceSource
}
