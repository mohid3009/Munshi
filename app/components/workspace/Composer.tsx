'use client'

import { PaperPlaneRight } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { Button } from '../ui/Button'

interface Props {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  inputRef: React.RefObject<HTMLTextAreaElement | null>
  busy: boolean
}

/** Plain multi-line text box: Enter or Ctrl+Enter sends, Shift+Enter adds a line. No voice, no auto-submit. */
export function Composer({ value, onChange, onSubmit, inputRef, busy }: Props) {
  const { t, state } = useApp()
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
      className="flex items-end gap-2"
    >
      <label htmlFor="story-input" className="sr-only">
        {t('workspace.composerLabel')}
      </label>
      <textarea
        id="story-input"
        ref={inputRef}
        value={value}
        rows={2}
        maxLength={4000}
        autoFocus
        placeholder={t(state.mode === 'writer' ? 'workspace.composerPlaceholder' : 'workspace.composerPlaceholderCitizen')}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            onSubmit()
          }
        }}
        className="focus-ring max-h-40 min-h-12 min-w-0 flex-1 resize-none rounded-xl border border-stone-500 bg-paper px-4 py-3 text-body-lg text-charcoal-900 transition-colors duration-200 ease-munshi [field-sizing:content] placeholder:text-charcoal-600 hover:border-charcoal-600 focus:border-brand"
      />
      <Button type="submit" disabled={value.trim() === ''} loading={busy} aria-label={t('workspace.send')} className="shrink-0 px-4 sm:px-6">
        <PaperPlaneRight size={20} weight="regular" aria-hidden="true" className="rtl:-scale-x-100" />
        <span className="max-sm:sr-only">{t('workspace.send')}</span>
      </Button>
    </form>
  )
}
