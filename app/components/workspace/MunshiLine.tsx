'use client'

import { ArrowClockwise, SpeakerHigh, SpeakerSlash } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { Logo } from '../shell/Logo'

const ICON_BTN =
  'focus-ring inline-flex size-[48px] shrink-0 items-center justify-center rounded-lg border border-transparent hover:bg-sand-200 disabled:opacity-60'

interface Props {
  reply: string
  /** Changes on every reply so identical consecutive replies are announced again. */
  replyId: number
  thinking: boolean
  voiceOn: boolean
  onReplay: () => void
  onToggleVoice: () => void
  /** Small tag next to the title, e.g. the Sample chip. */
  badge?: React.ReactNode
}

/** The "Munshi" reply line (PRD 11.1): an aria-live=polite region with speaker and mute. */
export function MunshiLine({ reply, replyId, thinking, voiceOn, onReplay, onToggleVoice, badge }: Props) {
  const { t } = useApp()
  return (
    <section aria-labelledby="munshi-line-title" className="card flex flex-col gap-2 border-accent-strong">
      <div className="flex items-center gap-3">
        <Logo size={32} />
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
          <h2 id="munshi-line-title" className="text-label font-semibold text-charcoal-600">
            {t('workspace.munshiTitle')}
          </h2>
          {badge}
        </div>
        <div className="-my-2 flex shrink-0 gap-1">
      <button
        type="button"
        className={ICON_BTN}
        onClick={onReplay}
        disabled={reply === ''}
        aria-label={t('workspace.replay')}
      >
        <ArrowClockwise size={24} weight="regular" aria-hidden="true" />
      </button>
      <button
        type="button"
        className={ICON_BTN}
        onClick={onToggleVoice}
        aria-pressed={voiceOn}
        aria-label={t('settings.voice')}
      >
        {voiceOn ? (
          <SpeakerHigh size={24} weight="regular" aria-hidden="true" />
        ) : (
          <SpeakerSlash size={24} weight="regular" aria-hidden="true" />
        )}
      </button>
        </div>
      </div>
      {thinking ? (
        <p aria-hidden="true" className="break-words text-body-lg font-medium text-charcoal-900">
          {t('workspace.thinking')}
        </p>
      ) : null}
      {/* Always mounted; the keyed span is replaced per reply so screen readers re-announce it. */}
      <p aria-live="polite" className={thinking ? 'sr-only' : reply ? 'break-words text-body-lg font-medium text-charcoal-900' : 'break-words text-body-lg text-charcoal-600'}>
        <span key={replyId}>{reply || t('workspace.replyPlaceholder')}</span>
      </p>
    </section>
  )
}
