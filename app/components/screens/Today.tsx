'use client'

import { useCallback, useEffect, useState } from 'react'
import { ArrowCounterClockwise, ClockCounterClockwise, Trash } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { deleteSession, listSessions } from '@/lib/session/store'
import { sessionToRow, type SessionRow } from '@/lib/session/rows'
import type { SessionRecord } from '@/lib/state/reducer'
import { Button } from '../ui/Button'
import { Chip } from '../ui/Chip'

export interface TodayProps {
  /** Reopen a saved session (reprint). Omit to hide the Reopen button. */
  onOpen?: (session: SessionRecord) => void
  /** Change this number to force a reload (e.g. after "delete all"). */
  refreshKey?: number
}

/** Today's sessions (FR-34, FR-35). Stored sessions older than 24 h are purged on load. */
export function Today({ onOpen, refreshKey = 0 }: TodayProps) {
  const { t, lang, settings } = useApp()
  const [sessions, setSessions] = useState<SessionRecord[] | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const load = useCallback(() => void listSessions().then(setSessions), [])
  useEffect(load, [load, refreshKey])

  async function remove(id: string) {
    await deleteSession(id)
    setConfirmId(null)
    load()
  }

  const time = new Intl.DateTimeFormat(lang, { hour: 'numeric', minute: '2-digit' })

  return (
    <section aria-labelledby="today-title" className="w-full">
      <h2 id="today-title" className="sr-only">
        {t('today.title')}
      </h2>
      {sessions && sessions.length === 0 ? (
        <div className="animate-msg-in flex flex-col items-start gap-3 py-6">
          <span aria-hidden="true" className="inline-flex size-12 items-center justify-center rounded-lg border border-sand-300 bg-sand-100 text-brand">
            <ClockCounterClockwise size={24} weight="regular" />
          </span>
          <p className="text-h3 font-semibold">{t('today.empty')}</p>
          <p className="text-body text-charcoal-600">{t('today.emptyHint')}</p>
        </div>
      ) : null}
      {sessions === null ? (
        <div aria-hidden="true" className="flex flex-col gap-3">
          <div className="skeleton h-16" data-busy="true" />
          <div className="skeleton h-16" data-busy="true" />
        </div>
      ) : null}
      <ul className="divide-y divide-sand-300">
        {(sessions ?? []).map((s) => {
          const row: SessionRow = sessionToRow(s, settings.formLang)
          const when = Date.parse(row.createdAt)
          return (
            <li key={row.id} className="animate-msg-in flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
              <div className="min-w-0 flex-1 basis-48">
                <p className="truncate text-body font-semibold">{row.name ?? t('today.unnamed')}</p>
                <p className="truncate text-label text-charcoal-600">
                  {row.formName ?? t('today.formPending')}
                  {Number.isFinite(when) ? ` · ${time.format(when)}` : ''}
                </p>
              </div>
              <Chip status={row.status === 'printed' ? 'ok' : 'unsure'}>
                {t(row.status === 'printed' ? 'today.statusPrinted' : 'today.statusFilling')}
              </Chip>
              {confirmId === row.id ? (
                <div role="group" aria-label={t('today.deleteConfirm')} className="flex w-full flex-wrap items-center gap-2">
                  <span className="text-label">{t('today.deleteConfirm')}</span>
                  <Button variant="primary" onClick={() => void remove(row.id)}>
                    {t('today.deleteYes')}
                  </Button>
                  <Button variant="secondary" onClick={() => setConfirmId(null)}>
                    {t('today.cancel')}
                  </Button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {onOpen ? (
                    <Button variant="secondary" onClick={() => onOpen(s)}>
                      <ArrowCounterClockwise size={20} weight="regular" aria-hidden="true" />
                      {t('today.reopen')}
                    </Button>
                  ) : null}
                  <Button variant="ghost" onClick={() => setConfirmId(row.id)}>
                    <Trash size={20} weight="regular" aria-hidden="true" />
                    {t('today.delete')}
                  </Button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
