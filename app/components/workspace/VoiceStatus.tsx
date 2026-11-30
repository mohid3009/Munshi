'use client'

import { useApp } from '@/lib/app/AppContext'
import type { VoiceComposer } from '@/lib/hooks/useVoiceComposer'
import { formatElapsed, type VoiceErrorKind } from '@/lib/voice/voiceLogic'
import { Banner } from '../ui/Banner'
import { Button } from '../ui/Button'
import { ListeningWave } from './ListeningWave'
import './voice.css'

const ERROR_KEY = {
  denied: 'voice.errDenied',
  noMic: 'voice.errNoMic',
  offline: 'voice.errOffline',
  network: 'voice.errNetwork',
  timeout: 'voice.errTimeout',
  tooLarge: 'voice.errTooLarge',
  keyNotSet: 'voice.errKeyNotSet',
  upstream: 'voice.errUpstream',
  rateLimited: 'voice.errRateLimited',
  empty: 'voice.errEmpty',
  unsupported: 'voice.errUnsupported',
} as const satisfies Record<VoiceErrorKind, string>

/** Everything the voice input shows around the composer: consent, errors, the listening row. The row's height is reserved. */
export function VoiceStatus({ voice, onRetry }: { voice: VoiceComposer; onRetry: () => void }) {
  const { t } = useApp()
  const { phase, engine, error, note, elapsedMs } = voice

  let row: React.ReactNode = null
  if (!voice.ready) row = null
  else if (engine === 'none') row = t('voice.unavailable')
  else if (phase === 'listening')
    row = (
      <>
        <span aria-hidden="true" className="vc-dot size-2 shrink-0 rounded-full bg-tertiary" />
        <span aria-hidden="true" className="font-semibold text-charcoal-900">
          {t('voice.listening')}
        </span>
        <ListeningWave getLevel={voice.getLevel} />
        <span className="ms-auto tabular-nums text-charcoal-900">{formatElapsed(elapsedMs)}</span>
      </>
    )
  else if (phase === 'transcribing')
    row = (
      <>
        <span aria-hidden="true" className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span key={i} className="vc-td size-2 rounded-full bg-tertiary" style={{ ['--i' as string]: i }} />
          ))}
        </span>
        <span className="font-semibold text-charcoal-900">{t('voice.transcribing')}</span>
      </>
    )
  else if (phase === 'starting') row = t('voice.starting')
  else row = t(engine === 'flow' ? 'voice.engineFlow' : 'voice.engineBrowser')

  return (
    <div className="flex flex-col gap-2">
      {phase === 'consent' ? (
        <Banner
          tone="info"
          title={t('voice.consentTitle')}
          action={
            <div className="flex gap-2">
              <Button variant="charcoal" onClick={voice.allow}>
                {t('voice.allow')}
              </Button>
              <Button variant="secondary" onClick={voice.decline}>
                {t('voice.notNow')}
              </Button>
            </div>
          }
        >
          {t('voice.consentText')}
        </Banner>
      ) : null}
      {error ? (
        <Banner
          tone={error === 'offline' ? 'offline' : 'error'}
          action={
            <Button variant="secondary" onClick={onRetry}>
              {t('voice.retry')}
            </Button>
          }
        >
          {t(ERROR_KEY[error])}
        </Banner>
      ) : null}
      {/* Announces "Listening" and "Stopped, text added" once each. */}
      <p aria-live="polite" className="sr-only">
        {note === 'listening' ? t('voice.listening') : note === 'added' ? t('voice.stoppedAdded') : ''}
      </p>
      <div className="flex min-h-10 items-center gap-3 text-label text-charcoal-600">
        {row}
      </div>
    </div>
  )
}
