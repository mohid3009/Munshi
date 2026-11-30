'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChatCircleText, MapPinLine, Printer } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { BUCKETS, countByBucket, filterComplaints, peopleOf, type Bucket } from '@/lib/app/dashboardLogic'
import { deleteComplaint, listComplaints } from '@/lib/session/store'
import type { SessionRecord } from '@/lib/state/reducer'
import type { StringKey } from '@/lib/i18n'
import { ComplaintRow } from '../dashboard/ComplaintRow'
import { ConfirmDelete } from '../dashboard/ConfirmDelete'
import { NewComplaintButton } from '../dashboard/NewComplaintButton'
import { Input } from '../ui/Input'
import { cn } from '../ui/cn'

const BUCKET_KEY: Record<Bucket, StringKey> = {
  draft: 'dashboard.statusDraft',
  filed: 'dashboard.statusFiled',
  in_progress: 'dashboard.statusInProgress',
  resolved: 'dashboard.statusResolved',
}

const EMPTY_LINES: { icon: typeof ChatCircleText; key: StringKey }[] = [
  { icon: ChatCircleText, key: 'dashboard.empty1' },
  { icon: MapPinLine, key: 'dashboard.empty2' },
  { icon: Printer, key: 'dashboard.empty3' },
]

/** Home screen: every complaint on this device, newest first (docs/COMPLAINT-MODEL.md). */
export function Dashboard() {
  const { t, lang, state, settings, dispatch } = useApp()
  const [list, setList] = useState<SessionRecord[] | null>(null)
  const [bucket, setBucket] = useState<Bucket | 'all'>('all')
  const [query, setQuery] = useState('')
  const [person, setPerson] = useState('')
  const [toDelete, setToDelete] = useState<SessionRecord | null>(null)
  const [stagger, setStagger] = useState(true)
  const headingRef = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => setList(await listComplaints()), [])
  useEffect(() => {
    void load()
  }, [load])
  // Stagger only the first paint of the list, not later reloads.
  useEffect(() => {
    if (list === null) return
    const id = window.setTimeout(() => setStagger(false), 1200)
    return () => window.clearTimeout(id)
  }, [list])

  const now = useMemo(() => Date.now(), [list])
  const counts = useMemo(() => countByBucket(list ?? []), [list])
  const people = useMemo(() => peopleOf(list ?? []), [list])
  const visible = useMemo(() => filterComplaints(list ?? [], { bucket, query, person }, lang), [list, bucket, query, person, lang])

  async function confirmDelete() {
    if (!toDelete) return
    await deleteComplaint(toDelete.id)
    setToDelete(null)
    await load()
    // The deleted row's button is gone, so focus lands on the page heading.
    window.setTimeout(() => headingRef.current?.querySelector('h1')?.focus(), 50)
  }

  const name = state.mode === 'writer' ? settings.writer?.name : settings.citizenProfile.name
  const empty = list !== null && list.length === 0
  const total = list?.length ?? 0

  return (
    <main id="main-content" data-screen="dashboard" className="container-page flex-1 py-8 md:py-12">
      <div className="panel mx-auto flex w-full max-w-5xl flex-col gap-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div ref={headingRef} className="min-w-0 flex-1 basis-64 space-y-3">
            <DashboardTitle title={t('dashboard.title')} />
            <p className="text-body-lg text-charcoal-600">
              {t('dashboard.greeting')}
              {name ? `, ${name}` : ''}. {t('dashboard.intro')}
            </p>
          </div>
          {empty ? null : <NewComplaintButton className="max-sm:w-full" />}
        </div>

        {list === null ? (
          <div role="status" className="space-y-3">
            <span className="sr-only">{t('dashboard.loading')}</span>
            <div aria-hidden="true" className="space-y-3">
              <div className="skeleton h-12" data-busy="true" />
              <div className="skeleton h-24" data-busy="true" />
              <div className="skeleton h-24" data-busy="true" />
            </div>
          </div>
        ) : null}

        {empty ? (
          <section aria-labelledby="empty-title" className="animate-screen-in flex flex-col items-start gap-6 border-y border-sand-300 py-8">
            <h2 id="empty-title" className="text-h2 font-semibold">
              {t('dashboard.emptyTitle')}
            </h2>
            <ul className="flex flex-col gap-4">
              {EMPTY_LINES.map(({ icon: LineIcon, key }) => (
                <li key={key} className="flex items-start gap-3 text-body-lg">
                  <LineIcon size={24} weight="regular" aria-hidden="true" className="mt-0.5 shrink-0 text-brand" />
                  {t(key)}
                </li>
              ))}
            </ul>
            <NewComplaintButton className="max-sm:w-full" />
          </section>
        ) : null}

        {list !== null && total > 0 ? (
          <div className="grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
            <fieldset className="min-w-0 lg:sticky lg:top-4 lg:self-start">
              <legend className="sr-only">{t('dashboard.summary')}</legend>
              <div className="grid grid-cols-2 border-y border-sand-300 sm:grid-cols-5 lg:grid-cols-1">
                <SummaryButton label={t('dashboard.statusAll')} n={total} active={bucket === 'all'} onClick={() => setBucket('all')} className="col-span-2 sm:col-span-1 lg:col-span-1" />
                {BUCKETS.map((b) => (
                  <SummaryButton key={b} label={t(BUCKET_KEY[b])} n={counts[b]} active={bucket === b} onClick={() => setBucket(b)} />
                ))}
              </div>
            </fieldset>

            <div className="flex min-w-0 flex-col gap-8">
            <div className="flex flex-wrap items-end gap-4">
              <Input
                className="min-w-0 flex-1 basis-56"
                label={t('dashboard.search')}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoComplete="off"
              />
              {state.mode === 'writer' && people.length > 0 ? (
                <div className="flex min-w-0 flex-1 basis-48 flex-col gap-2">
                  <label htmlFor="dash-person" className="text-label font-semibold">
                    {t('dashboard.person')}
                  </label>
                  <select
                    id="dash-person"
                    value={person}
                    onChange={(e) => setPerson(e.target.value)}
                    className="focus-ring min-h-12 w-full rounded-lg border border-stone-500 bg-paper px-4 text-base text-charcoal-900 hover:border-charcoal-600"
                  >
                    <option value="">{t('dashboard.personAll')}</option>
                    {people.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>

            {visible.length === 0 ? (
              <p role="status" className="text-body text-charcoal-600">
                {t('dashboard.noMatch')}
              </p>
            ) : (
              <ul aria-label={t('dashboard.list')} className="divide-y divide-sand-300 border-y border-sand-300">
                {visible.map((s, i) => (
                  <ComplaintRow
                    key={s.id}
                    session={s}
                    now={now}
                    index={i}
                    stagger={stagger}
                    onOpen={() => dispatch({ type: 'OPEN_COMPLAINT', session: s })}
                    onDelete={() => setToDelete(s)}
                  />
                ))}
              </ul>
            )}
            </div>
          </div>
        ) : null}

        <p className="text-label text-charcoal-600">{t('dashboard.savedNote')}</p>
      </div>

      <ConfirmDelete
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={() => void confirmDelete()}
        title={t('dashboard.deleteTitle')}
        body={t('dashboard.deleteBody')}
        yes={t('dashboard.deleteYes')}
        cancel={t('dashboard.cancel')}
        closeLabel={t('settings.close')}
      />
    </main>
  )
}

/** PageTitle with a focusable h1 so focus can land on it after a delete. */
function DashboardTitle({ title }: { title: string }) {
  return (
    <div className="flex flex-col gap-3">
      <span aria-hidden="true" className="animate-rule-in h-1 w-12 rounded-lg bg-charcoal-900" />
      <h1 tabIndex={-1} className="text-h1 font-semibold focus:outline-none">
        {title}
      </h1>
    </div>
  )
}

function SummaryButton({ label, n, active, onClick, className }: { label: string; n: number; active: boolean; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'focus-ring flex min-h-[48px] flex-col items-start justify-center gap-0.5 border-sand-300 px-4 py-3 text-start transition-colors duration-200 ease-munshi hover:bg-sand-200 max-sm:border-b sm:border-s sm:first:border-s-0 lg:flex-row-reverse lg:items-center lg:justify-between lg:border-s-0 lg:border-b lg:last:border-b-0',
        active ? 'bg-tertiary-soft text-tertiary-strong hover:bg-tertiary-soft' : 'text-charcoal-900',
        className,
      )}
    >
      <span className="text-h2 font-semibold leading-none">{n}</span>
      <span className="break-words text-label font-semibold">{label}</span>
    </button>
  )
}
