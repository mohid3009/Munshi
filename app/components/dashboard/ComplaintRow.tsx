'use client'

import { CalendarCheck, Trash, UserCircle } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { checklistProgress, complaintTitle, followUpState, pick } from '@/lib/app/dashboardLogic'
import { getRoute } from '@/lib/complaints'
import type { SessionRecord } from '@/lib/state/reducer'
import { Button } from '../ui/Button'
import { StatusBadge } from './StatusBadge'

interface Props {
  session: SessionRecord
  now: number
  index: number
  /** Stagger the entrance (first load only). */
  stagger: boolean
  onOpen: () => void
  onDelete: (trigger: HTMLButtonElement) => void
}

export function ComplaintRow({ session: s, now, index, stagger, onOpen, onDelete }: Props) {
  const { t, lang } = useApp()
  const route = s.routeId ? getRoute(s.routeId) : undefined
  const title = complaintTitle(s, lang)
  const date = new Intl.DateTimeFormat(lang, { dateStyle: 'medium' })
  const status = s.trackStatus ?? 'draft'
  const due = followUpState(s, now) === 'due'
  const progress = checklistProgress(s, route)
  const name = title.text || t('dashboard.untitled')
  const meta: string[] = []
  if (s.filedAt && Number.isFinite(Date.parse(s.filedAt))) meta.push(t('dashboard.filedOn', { date: date.format(Date.parse(s.filedAt)) }))
  else if (status === 'draft') meta.push(t('dashboard.draft'))
  if (s.referenceNo) meta.push(t('dashboard.ref', { ref: s.referenceNo }))
  if (progress) meta.push(t('dashboard.progress', { done: progress.done, total: progress.total }))

  return (
    <li
      className="animate-msg-in row-lift flex flex-wrap items-center gap-x-4 gap-y-3 py-4"
      style={stagger ? { animationDelay: `${Math.min(index, 8) * 60}ms` } : undefined}
    >
      <div className="min-w-0 flex-1 basis-56 space-y-1">
        <p className="break-words text-body font-semibold" lang={title.routeLang ? lang : undefined}>
          {name}
        </p>
        {route ? (
          <p className="break-words text-label text-charcoal-600" lang={lang}>
            {pick(route.authority.name, lang)}
          </p>
        ) : null}
        {meta.length > 0 ? <p className="break-words text-label text-charcoal-600">{meta.join(' · ')}</p> : null}
        {s.onBehalfOf ? (
          <p className="flex items-center gap-1.5 break-words text-label text-charcoal-600">
            <UserCircle size={16} weight="regular" aria-hidden="true" className="shrink-0" />
            {t('dashboard.forPerson', { name: s.onBehalfOf })}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <StatusBadge status={status} />
          {due ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-unsure bg-unsure-soft px-2.5 py-1 text-label font-semibold text-unsure">
              <CalendarCheck size={16} weight="regular" aria-hidden="true" />
              {t('dashboard.followUpDue')}
            </span>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={onOpen} aria-label={`${t('dashboard.open')}: ${name}`}>
          {t('dashboard.open')}
        </Button>
        <Button variant="ghost" onClick={(e) => onDelete(e.currentTarget)} aria-label={`${t('dashboard.delete')}: ${name}`}>
          <Trash size={20} weight="regular" aria-hidden="true" />
          {t('dashboard.delete')}
        </Button>
      </div>
    </li>
  )
}
