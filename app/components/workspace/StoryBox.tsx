'use client'

import { Flask, Microphone, Stop } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import type { VoiceSource } from '@/lib/voice/types'
import { Button } from '../ui/Button'

const SOURCE_KEY = {
  browser: 'workspace.voiceSourceBrowser',
  flowApp: 'workspace.voiceSourceFlowApp',
  flowApi: 'workspace.voiceSourceFlowApi',
} as const

interface Props {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  inputRef: React.RefObject<HTMLTextAreaElement | null>
  listening: boolean
  micSource: VoiceSource | null
  onMic: () => void
  micError: 'errors.micDenied' | 'errors.micUnsupported' | 'errors.apiError' | null
  /** Show the "Try the sample" button (listening screen only). */
  showSample: boolean
  onSample: () => void
}

/** The always-focused story box. Ctrl+Enter submits at once (FR-11). */
export function StoryBox({ value, onChange, onSubmit, inputRef, listening, micSource, onMic, micError, showSample, onSample }: Props) {
  const { t } = useApp()
  return (
    <section aria-labelledby="story-title" className="card flex flex-col gap-3">
      <h2 id="story-title" className="text-h3 font-semibold">
        {t('workspace.storyTitle')}
      </h2>
      <label htmlFor="story-input" className="sr-only">
        {t('workspace.storyLabel')}
      </label>
      <textarea
        id="story-input"
        ref={inputRef}
        value={value}
        rows={5}
        maxLength={4000}
        autoFocus
        placeholder={t('workspace.storyPlaceholder')}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault()
            onSubmit()
          }
        }}
        className="focus-ring min-h-40 w-full resize-y rounded-lg border border-stone-500 bg-paper px-4 py-3 text-body-lg text-charcoal-900 placeholder:text-charcoal-600"
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={onMic} aria-pressed={listening} className="max-sm:w-full">
          {listening ? (
            <Stop size={20} weight="regular" aria-hidden="true" />
          ) : (
            <Microphone size={20} weight="regular" aria-hidden="true" />
          )}
          {t('workspace.listen')}
        </Button>
        {listening && micSource ? <span className="text-label text-charcoal-600">{t(SOURCE_KEY[micSource])}</span> : null}
        {showSample ? (
          <Button variant="ghost" onClick={onSample} className="max-sm:w-full">
            <Flask size={20} weight="regular" aria-hidden="true" />
            {t('errors.trySample')}
          </Button>
        ) : null}
      </div>
      {micError ? (
        <p role="alert" className="text-label font-medium text-missing">
          {t(micError)}
        </p>
      ) : null}
      <p className="border-t border-sand-300 pt-3 text-label text-charcoal-600">{t('workspace.commandHint')}</p>
    </section>
  )
}
