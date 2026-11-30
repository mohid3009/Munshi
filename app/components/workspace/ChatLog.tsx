'use client'

import { ArrowCounterClockwise, Check, CheckCircle, Circle, CircleNotch, Eye, Flask } from '@phosphor-icons/react'
import { useEffect, useRef } from 'react'
import { useApp } from '@/lib/app/AppContext'
import { FALLBACK_ROUTE_ID, getRoute } from '@/lib/complaints'
import { confidenceLevel, stepStates, type QuickReply, type StepKey } from '@/lib/app/workspaceLogic'
import type { ChatMessage } from '@/lib/app/useWorkspace'
import { Button } from '../ui/Button'
import { Logo } from '../shell/Logo'

const STEP_KEY = {
  understand: 'workspace.stepUnderstand',
  choose: 'workspace.stepChoose',
  fill: 'workspace.stepFill',
  describe: 'workspace.stepDescribe',
} as const satisfies Record<StepKey, string>

const CONF_KEY = { high: 'workspace.confHigh', mid: 'workspace.confMid', low: 'workspace.confLow' } as const

const QUICK = {
  yes: { key: 'workspace.chipRight', Icon: Check },
  undo: { key: 'workspace.chipUndo', Icon: ArrowCounterClockwise },
  preview: { key: 'workspace.chipPreview', Icon: Eye },
  sample: { key: 'errors.trySample', Icon: Flask },
} as const

interface Props {
  /** Voice is usable: add the one-line microphone hint under the greeting. */
  micHint?: boolean
  messages: ChatMessage[]
  /** The route choices stay tappable only while the reducer is choosing. */
  choosing: boolean
  onAccept: (routeId: string) => void
  onNoneFit: () => void
  quickList: QuickReply[]
  onQuick: (kind: QuickReply) => void
  /** Changes on every reply so identical consecutive replies are announced again. */
  announce: { id: number; text: string }
}

function Trail({ keys, done }: { keys: StepKey[]; done: number }) {
  const { t } = useApp()
  return (
    <ul className="mt-2 flex flex-col gap-1 text-label text-charcoal-600">
      {stepStates(keys, done).map(({ key, state }) => (
        <li key={key} className="flex items-center gap-2">
          {state === 'done' ? (
            <CheckCircle size={16} weight="regular" aria-hidden="true" className="animate-tick text-tertiary" />
          ) : state === 'active' ? (
            <CircleNotch size={16} weight="regular" aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
          ) : (
            <Circle size={16} weight="regular" aria-hidden="true" />
          )}
          <span>{t(STEP_KEY[key])}</span>
          <span className="sr-only">{state === 'done' ? t('workspace.stepDone') : state === 'active' ? t('workspace.stepWorking') : ''}</span>
        </li>
      ))}
    </ul>
  )
}

/** The conversation: assistant and writer messages, step trails, form choices, quick replies. */
export function ChatLog({ micHint, messages, choosing, onAccept, onNoneFit, quickList, onQuick, announce }: Props) {
  const { t, lang, state } = useApp()
  const mode = state.mode
  const endRef = useRef<HTMLDivElement>(null)
  const last = messages[messages.length - 1]

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' })
  }, [messages])

  const bubble = 'min-w-0 max-w-full break-words border px-4 py-3 text-body-lg'
  const munshiBubble = `${bubble} rounded-2xl rounded-ss-sm border-sand-300 bg-sand-50 text-charcoal-900`
  const writerBubble = `${bubble} rounded-2xl rounded-se-sm border-brand bg-brand text-on-brand`
  const avatar = (
    <span aria-hidden="true" className="mt-1 inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-sand-300 bg-sand-50">
      <Logo size={22} />
    </span>
  )

  return (
    <section aria-labelledby="chat-title" className="flex flex-col gap-3">
      <h2 id="chat-title" className="sr-only">
        {t('workspace.chatLabel')}
      </h2>
      {/* The visual log is silent; this region announces each reply, even an identical one. */}
      <p aria-live="polite" className="sr-only">
        <span key={announce.id}>{announce.text}</span>
      </p>
      <ol className="flex flex-col gap-3">
        <li className="animate-msg-in flex items-start gap-3">
          {avatar}
          <div className={munshiBubble}>
            {t(mode === 'writer' ? 'workspace.greeting' : 'workspace.greetingCitizen')}
            {micHint && messages.length === 0 ? <p className="mt-2 text-label text-charcoal-600">{t('workspace.emptyMicHint')}</p> : null}
          </div>
        </li>
        {messages.map((m) => (
          <li key={m.id} className={`animate-msg-in flex items-start gap-3 ${m.who === 'writer' ? 'justify-end ps-12' : ''}`}>
            {m.who === 'writer' ? null : avatar}
            <div className={m.who === 'writer' ? writerBubble : munshiBubble}>
            <span className="sr-only">{m.who === 'writer' ? t('workspace.you') : t('workspace.munshiTitle')}: </span>
            {m.text ? <p>{m.text}</p> : null}
            {m.steps ? <Trail keys={m.steps.keys} done={m.steps.done} /> : null}
            {m.routes && m === last && choosing ? (
              <div className="mt-4 flex flex-col gap-2">
                {m.routes.map((s, i) => {
                  const route = getRoute(s.routeId)
                  if (!route) return null
                  return (
                    <Button
                      key={s.routeId}
                      variant={i === 0 ? 'primary' : 'secondary'}
                      onClick={() => onAccept(s.routeId)}
                      className="h-auto flex-col items-start gap-1 py-3 text-start"
                    >
                      <span lang={lang}>{route.titles[lang]}</span>
                      <span lang={lang} className="text-label font-normal">
                        {t('workspace.routeGoesTo')}: {route.authority.name[lang]}
                      </span>
                      <span className="text-label font-normal">
                        {i === 0 ? `${t('suggest.bestMatch')} · ` : ''}
                        {m.source === 'keywords' ? '' : `${t('suggest.reasonLabel')}: `}
                        {s.reason} · {t(CONF_KEY[confidenceLevel(s.confidence)])}
                      </span>
                    </Button>
                  )
                })}
                {m.routes.some((x) => x.routeId === FALLBACK_ROUTE_ID) ? null : (
                  <Button variant="ghost" onClick={onNoneFit} className="self-start">
                    {t('workspace.noneOfThese')}
                  </Button>
                )}
                {m.source === 'keywords' ? <p className="text-label text-charcoal-600">{t('workspace.sourceKeywords')}</p> : null}
              </div>
            ) : null}
            </div>
          </li>
        ))}
      </ol>
      {quickList.length > 0 && (!last || last.who === 'munshi') ? (
        <div role="group" aria-label={t('workspace.chatLabel')} className="flex flex-wrap gap-2">
          {quickList.map((q) => {
            const { key, Icon } = QUICK[q]
            return (
              <Button key={q} variant="secondary" onClick={() => onQuick(q)}>
                <Icon size={20} weight="regular" aria-hidden="true" />
                {t(key)}
              </Button>
            )
          })}
        </div>
      ) : null}
      <div ref={endRef} className="scroll-mb-40" />
    </section>
  )
}
