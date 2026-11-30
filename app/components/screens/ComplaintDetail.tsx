'use client'

import { useState } from 'react'
import {
  ArrowLeft,
  ArrowSquareOut,
  CalendarCheck,
  ChatCircleText,
  Check,
  Copy,
  Flag,
  PaperPlaneTilt,
  Phone,
  Trash,
  type Icon,
} from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import {
  checklistProgress,
  complaintTitle,
  followUpState,
  fromDateInput,
  helplinePhone,
  pick,
  shouldOfferEscalation,
  statusPageUrl,
  telHref,
  toDateInput,
} from '@/lib/app/dashboardLogic'
import { COMPLAINT_STATUSES, getRoute, type ComplaintStatus, type TimelineEvent } from '@/lib/complaints'
import { deleteComplaint } from '@/lib/session/store'
import { Banner } from '../ui/Banner'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { ConfirmDelete } from '../dashboard/ConfirmDelete'
import { StatusBadge, statusKey } from '../dashboard/StatusBadge'

const LINK_BTN =
  'focus-ring inline-flex min-h-12 select-none items-center justify-center gap-2 rounded-lg border px-6 text-base font-semibold transition-[transform,background-color,border-color] duration-200 ease-munshi active:scale-[0.98]'

const EVENT_ICON: Record<TimelineEvent['kind'], Icon> = {
  created: Flag,
  status: Check,
  note: ChatCircleText,
  filed: PaperPlaneTilt,
  escalated: Flag,
  followup: CalendarCheck,
}

/** One filed complaint: status, reference, follow-up date, history and where to check or escalate. */
export function ComplaintDetail() {
  const { t, lang, state, dispatch } = useApp()
  const s = state.session
  const [ref, setRef] = useState<string | null>(null)
  const [refSaved, setRefSaved] = useState(false)
  const [note, setNote] = useState('')
  const [copyMsg, setCopyMsg] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (!s) {
    return (
      <main id="main-content" data-screen="complaint" className="container-page flex-1 py-8 md:py-12">
        <div className="panel mx-auto flex w-full max-w-3xl flex-col items-start gap-6">
          <h1 className="text-h1 font-semibold">{t('complaint.missing')}</h1>
          <Button variant="secondary" onClick={() => dispatch({ type: 'BACK_TO_DASHBOARD' })}>
            <ArrowLeft size={20} weight="regular" aria-hidden="true" />
            {t('complaint.back')}
          </Button>
        </div>
      </main>
    )
  }

  const now = Date.now()
  const route = s.routeId ? getRoute(s.routeId) : undefined
  const title = complaintTitle(s, lang)
  const status: ComplaintStatus = s.trackStatus ?? 'draft'
  const dateFmt = new Intl.DateTimeFormat(lang, { dateStyle: 'medium' })
  const dateTimeFmt = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' })
  const fmtDay = (iso: string) => (Number.isFinite(Date.parse(iso)) ? dateFmt.format(Date.parse(iso)) : iso)
  const refValue = ref ?? s.referenceNo ?? ''
  const due = followUpState(s, now) === 'due'
  const progress = checklistProgress(s, route)
  const statusUrl = statusPageUrl(route)
  const phone = helplinePhone(route)
  const offerEscalation = shouldOfferEscalation(s, route, now)
  const timeline = [...(s.timeline ?? [])].reverse()
  const at = () => new Date().toISOString()

  async function copyRef(): Promise<boolean> {
    const value = (s?.referenceNo ?? '').trim()
    if (!value) return false
    try {
      await navigator.clipboard.writeText(value)
      return true
    } catch {
      return false
    }
  }

  async function onCopyClick() {
    setCopyMsg((await copyRef()) ? t('complaint.copied') : t('complaint.copyFailed'))
  }

  async function onStatusPage() {
    // The link itself opens in a new tab; copying first lets the user paste on the portal.
    if (s?.referenceNo && (await copyRef())) setCopyMsg(t('complaint.statusPageCopied'))
  }

  function saveRef(e: React.FormEvent) {
    e.preventDefault()
    const next = refValue.trim()
    if (next === (s?.referenceNo ?? '')) return
    dispatch({ type: 'UPDATE_COMPLAINT', at: at(), patch: { referenceNo: next } })
    setRefSaved(true)
  }

  function addNote(e: React.FormEvent) {
    e.preventDefault()
    if (!note.trim()) return
    dispatch({ type: 'UPDATE_COMPLAINT', at: at(), log: { kind: 'note', text: note } })
    setNote('')
  }

  function setFollowUp(value: string) {
    const iso = fromDateInput(value)
    dispatch({
      type: 'UPDATE_COMPLAINT',
      at: at(),
      patch: { followUpAt: iso },
      log: { kind: 'followup', ...(iso ? { text: value } : {}) },
    })
  }

  function describe(e: TimelineEvent): string {
    switch (e.kind) {
      case 'created':
        return t('complaint.evCreated')
      case 'filed':
        return t('complaint.evFiled')
      case 'escalated':
        return t('complaint.evEscalated')
      case 'status':
        return e.status ? t('complaint.evStatus', { status: t(statusKey(e.status)) }) : t('complaint.evNote')
      case 'followup':
        return e.text ? t('complaint.evFollowup', { date: fmtDay(e.text) }) : t('complaint.evFollowupCleared')
      default:
        return e.text ?? t('complaint.evNote')
    }
  }

  async function doDelete() {
    if (!s) return
    await deleteComplaint(s.id)
    setConfirmDelete(false)
    dispatch({ type: 'BACK_TO_DASHBOARD' })
  }

  return (
    <main id="main-content" data-screen="complaint" className="container-page flex-1 py-8 md:py-12">
      <div className="panel mx-auto flex w-full max-w-3xl flex-col gap-8">
        <div>
          <Button variant="ghost" className="-ms-4" onClick={() => dispatch({ type: 'BACK_TO_DASHBOARD' })}>
            <ArrowLeft size={20} weight="regular" aria-hidden="true" className="rtl:rotate-180" />
            {t('complaint.back')}
          </Button>
        </div>

        <header className="flex flex-col gap-3">
          <span aria-hidden="true" className="animate-rule-in h-1 w-12 rounded-lg bg-charcoal-900" />
          <h1 className="break-words text-h1 font-semibold" lang={title.routeLang ? lang : undefined}>
            {title.text || t('complaint.untitled')}
          </h1>
          {route ? (
            <p className="break-words text-body-lg text-charcoal-600" lang={lang}>
              {t('complaint.office')}: {pick(route.authority.name, lang)}
            </p>
          ) : null}
          {s.onBehalfOf ? <p className="break-words text-body text-charcoal-600">{t('dashboard.forPerson', { name: s.onBehalfOf })}</p> : null}
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={status} />
            {due ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-unsure bg-unsure-soft px-2.5 py-1 text-label font-semibold text-unsure">
                <CalendarCheck size={16} weight="regular" aria-hidden="true" />
                {t('dashboard.followUpDue')}
              </span>
            ) : null}
          </div>
        </header>

        {offerEscalation && route ? (
          <Banner tone="info" title={t('complaint.escalateTitle')}>
            <p className="text-body">{t('complaint.escalateBody')}</p>
            <ol className="mt-3 flex flex-col gap-3">
              {route.escalation.map((e) => (
                <li key={e.level} className="space-y-1" lang={lang}>
                  <p className="text-label font-semibold text-charcoal-600">{t('complaint.escalateStep', { n: e.level })}</p>
                  <p className="break-words text-body font-semibold">{pick(e.title, lang)}</p>
                  <p className="break-words text-body">{pick(e.detail, lang)}</p>
                  {e.url ? (
                    <a href={e.url} target="_blank" rel="noopener noreferrer" className="focus-ring inline-flex min-h-12 items-center gap-2 text-base font-semibold text-tertiary underline underline-offset-4 hover:text-tertiary-strong">
                      {t('complaint.openLink')}
                      <ArrowSquareOut size={20} weight="regular" aria-hidden="true" />
                    </a>
                  ) : null}
                </li>
              ))}
            </ol>
          </Banner>
        ) : null}

        <section aria-label={t('complaint.status')} className="flex flex-col gap-6">

          <div className="flex flex-col gap-2">
            <label htmlFor="c-status" className="text-label font-semibold">
              {t('complaint.status')}
            </label>
            <select
              id="c-status"
              value={status}
              onChange={(e) => dispatch({ type: 'UPDATE_COMPLAINT', at: at(), status: e.target.value as ComplaintStatus })}
              aria-describedby="c-status-help"
              className="focus-ring min-h-12 w-full rounded-lg border border-stone-500 bg-paper px-4 text-base text-charcoal-900 hover:border-charcoal-600 sm:max-w-sm"
            >
              {COMPLAINT_STATUSES.map((v) => (
                <option key={v} value={v}>
                  {t(statusKey(v))}
                </option>
              ))}
            </select>
            <p id="c-status-help" className="text-label text-charcoal-600">
              {t('complaint.statusHelp')}
            </p>
          </div>

          <form onSubmit={saveRef} className="flex flex-col items-start gap-3">
            <Input
              className="sm:max-w-sm"
              label={t('complaint.reference')}
              hint={t('complaint.referenceHint')}
              value={refValue}
              onChange={(e) => {
                setRef(e.target.value)
                setRefSaved(false)
              }}
              autoComplete="off"
              spellCheck={false}
            />
            <Button type="submit" variant="secondary">
              {t('setup.save')}
            </Button>
            <p role="status" className="text-label text-ok">
              {refSaved ? t('settings.saved') : ''}
            </p>
          </form>

          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <dt className="text-label font-semibold">{t('complaint.filedDate')}</dt>
              <dd className="text-body">{s.filedAt ? fmtDay(s.filedAt) : t('complaint.notFiled')}</dd>
            </div>
          </dl>
          {progress ? <p className="text-body">{t('complaint.progress', progress)}</p> : null}

          <Input
            className="sm:max-w-sm"
            label={t('complaint.followUp')}
            hint={t('complaint.followUpHint')}
            type="date"
            value={toDateInput(s.followUpAt)}
            onChange={(e) => setFollowUp(e.target.value)}
          />
          {due ? (
            <p role="status" className="flex items-start gap-2 text-label font-semibold text-unsure">
              <CalendarCheck size={20} weight="regular" aria-hidden="true" className="shrink-0" />
              {t('complaint.followUpDue')}
            </p>
          ) : null}
        </section>

        <section aria-label={t('complaint.statusPage')} className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-3">
            {statusUrl ? (
              <a
                href={statusUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => void onStatusPage()}
                className={`${LINK_BTN} border-brand bg-brand text-on-brand hover:border-brand-hover hover:bg-brand-hover max-sm:w-full`}
              >
                <ArrowSquareOut size={20} weight="regular" aria-hidden="true" />
                {t('complaint.statusPage')}
              </a>
            ) : null}
            {s.referenceNo ? (
              <Button variant="secondary" className="max-sm:w-full" onClick={() => void onCopyClick()}>
                <Copy size={20} weight="regular" aria-hidden="true" />
                {t('complaint.copyRef')}
              </Button>
            ) : null}
            {phone ? (
              <a href={telHref(phone)} className={`${LINK_BTN} border-stone-500 text-charcoal-900 hover:border-charcoal-600 hover:bg-sand-200 max-sm:w-full`}>
                <Phone size={20} weight="regular" aria-hidden="true" />
                {t('complaint.call', { phone })}
              </a>
            ) : null}
          </div>
          <p role="status" className="min-h-6 text-label text-ok">
            {copyMsg}
          </p>
        </section>

        <section aria-labelledby="timeline-title" className="flex flex-col gap-4">
          <h2 id="timeline-title" className="text-h2 font-semibold">
            {t('complaint.timeline')}
          </h2>
          <form onSubmit={addNote} className="flex flex-col items-start gap-3">
            <Input
              label={t('complaint.noteLabel')}
              hint={t('complaint.noteHint')}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              autoComplete="off"
            />
            <Button type="submit" variant="secondary" disabled={!note.trim()}>
              {t('complaint.noteAdd')}
            </Button>
          </form>
          {timeline.length === 0 ? (
            <p className="text-body text-charcoal-600">{t('complaint.timelineEmpty')}</p>
          ) : (
            <ol className="divide-y divide-sand-300 border-y border-sand-300">
              {timeline.map((e, idx) => {
                const EventIcon = EVENT_ICON[e.kind]
                return (
                  <li key={e.id} className="flex items-start gap-3 py-3">
                    <EventIcon size={20} weight="regular" aria-hidden="true" className={`mt-1 shrink-0 ${idx === 0 ? 'text-tertiary' : 'text-charcoal-600'}`} />
                    <div className="min-w-0 space-y-0.5">
                      <p className="break-words text-body">{describe(e)}</p>
                      <p className="text-label text-charcoal-600">
                        <time dateTime={e.at}>{Number.isFinite(Date.parse(e.at)) ? dateTimeFmt.format(Date.parse(e.at)) : e.at}</time>
                      </p>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </section>

        <div className="border-t border-sand-300 pt-6">
          <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
            <Trash size={20} weight="regular" aria-hidden="true" />
            {t('complaint.delete')}
          </Button>
        </div>
      </div>

      <ConfirmDelete
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => void doDelete()}
        title={t('complaint.deleteTitle')}
        body={t('complaint.deleteBody')}
        yes={t('complaint.deleteYes')}
        cancel={t('complaint.cancel')}
        closeLabel={t('settings.close')}
      />
    </main>
  )
}
