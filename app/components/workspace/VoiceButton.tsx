'use client'

import { Microphone, Stop } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import type { VoicePhase } from '@/lib/hooks/useVoiceComposer'
import './voice.css'

interface Props {
  phase: VoicePhase
  onToggle: () => void
}

/** 48 px mic toggle. While listening it turns into a charcoal Stop button with a slow ring. */
export function VoiceButton({ phase, onToggle }: Props) {
  const { t } = useApp()
  const on = phase === 'listening'
  const busy = phase === 'starting' || phase === 'transcribing'
  const Icon = on ? Stop : Microphone
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      aria-busy={busy || undefined}
      disabled={phase === 'transcribing'}
      aria-label={t(on ? 'voice.stop' : 'voice.start')}
      className={`focus-ring relative inline-flex size-12 shrink-0 select-none items-center justify-center rounded-lg border transition-colors duration-200 ease-munshi disabled:pointer-events-none disabled:opacity-60 ${
        on
          ? 'border-charcoal-900 bg-charcoal-900 text-sand-50 hover:bg-charcoal-800'
          : 'border-charcoal-900 bg-transparent text-charcoal-900 hover:bg-sand-200'
      }`}
    >
      {on ? <span aria-hidden="true" className="vc-ring" /> : null}
      <Icon size={22} weight="regular" aria-hidden="true" />
    </button>
  )
}
