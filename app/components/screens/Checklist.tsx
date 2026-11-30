'use client'
// The checklist screen: what to have ready before going to the office or portal.
// Official items come from the route data; a group the route does not list is
// general guidance and says so (docs/COMPLAINT-MODEL.md, "Checklist").
import '../../workspace.css'
import { useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, Check } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { checklistProgress } from '@/lib/app/workspaceLogic'
import { checklistForRoute, documentKey, getRoute, type ChecklistGroup } from '@/lib/complaints'
import { Button } from '../ui/Button'
import { Chip } from '../ui/Chip'
import { ExternalLink, RouteNotices } from '../complaint/RouteNotices'

interface Row {
  key: string
  label: string
  hint?: string
  tag?: string
}

function Group({
  group,
  title,
  rows,
  general,
  sourceUrl,
  baseDelay,
}: {
  group: ChecklistGroup
  title: string
  rows: Row[]
  general: boolean
  sourceUrl: string
  baseDelay: number
}) {
  const { t, lang, state, dispatch } = useApp()
  const ticks = state.session?.checklist?.[group] ?? {}
  return (
    <fieldset className="min-w-0 border-0 p-0">
      <legend className="mb-1 w-full text-h3 font-semibold">{title}</legend>
      <div className="mb-2 text-label text-charcoal-600">
        {general ? (
          <Chip status="neutral">{t('checklist.general')}</Chip>
        ) : (
          <ExternalLink href={sourceUrl} className="text-label">
            {t('checklist.official')}
          </ExternalLink>
        )}
      </div>
      <ul className="flex flex-col divide-y divide-sand-300 border-y border-sand-300">
        {rows.map((row, i) => {
          const id = `chk-${group}-${row.key}`
          return (
            <li key={row.key} className="ws-reveal" style={{ '--d': `${baseDelay + i * 60}ms` } as React.CSSProperties}>
              <label htmlFor={id} className="flex min-h-12 cursor-pointer items-start gap-3 py-3">
                <span className="relative mt-0.5 inline-flex size-6 shrink-0">
                  <input
                    id={id}
                    type="checkbox"
                    checked={ticks[row.key] === true}
                    onChange={(e) => dispatch({ type: 'TOGGLE_CHECKLIST', group, key: row.key, done: e.target.checked })}
                    className="focus-ring peer size-6 cursor-pointer appearance-none rounded-md border border-stone-500 bg-paper transition-colors duration-200 ease-munshi checked:border-tertiary checked:bg-tertiary hover:border-charcoal-600"
                  />
                  <Check
                    size={18}
                    weight="regular"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 m-auto scale-50 text-on-tertiary opacity-0 transition-[opacity,transform] duration-300 ease-munshi peer-checked:scale-100 peer-checked:opacity-100"
                  />
                </span>
                <span className="min-w-0 flex-1 break-words" lang={lang}>
                  <span className="text-body-lg">{row.label}</span>
                  {row.tag ? <span className="ms-2 text-label text-charcoal-600">{row.tag}</span> : null}
                  {row.hint ? <span className="block text-body text-charcoal-600">{row.hint}</span> : null}
                </span>
              </label>
            </li>
          )
        })}
      </ul>
    </fieldset>
  )
}

export function Checklist() {
  const { t, lang, state, dispatch } = useApp()
  const heading = useRef<HTMLHeadingElement>(null)
  const session = state.session
  const route = session?.routeId ? getRoute(session.routeId) : undefined

  // A new screen starts at its heading, so a screen reader reads it from the top.
  useEffect(() => heading.current?.focus(), [])

  if (!session || !route) return null
  const list = checklistForRoute(route)
  const { done, total } = checklistProgress(list, session.checklist)
  const detailRows: Row[] = list.details.items.map((d) => ({ key: d.key, label: d.label[lang], hint: d.hint?.[lang] }))
  const docRows: Row[] = list.documents.items.map((d, i) => ({
    key: documentKey(i),
    label: d.label[lang],
    hint: d.hint?.[lang],
    tag: d.required ? t('checklist.required') : t('checklist.optional'),
  }))
  const general = list.details.generalGuidance || list.documents.generalGuidance

  return (
    <main id="main-content" data-screen={state.screen} className="flex flex-1 flex-col">
      <div className="container-page flex max-w-3xl flex-1 flex-col py-6 md:py-10">
       <div className="panel flex flex-col gap-6">
        <header className="flex flex-col gap-2">
          <p className="eyebrow">{t('checklist.eyebrow')}</p>
          <h1 ref={heading} tabIndex={-1} lang={lang} className="text-h1 font-semibold outline-none">
            {route.titles[lang]}
          </h1>
          <p lang={lang} className="text-body-lg text-charcoal-600">
            {t('checklist.goesTo')}: {route.authority.name[lang]}
          </p>
          <p className="text-body">{t(state.mode === 'writer' ? 'checklist.introWriter' : 'checklist.introCitizen')}</p>
        </header>

        <RouteNotices route={route} generalGuidance={general} />

        <div>
          <p aria-live="polite" className="text-body font-semibold">
            {t('checklist.progress', { done, total })}
          </p>
          <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-lg bg-sand-300">
            <div
              className="h-full origin-left rounded-lg bg-tertiary transition-transform duration-300 ease-munshi rtl:origin-right"
              style={{ transform: `scaleX(${total === 0 ? 0 : done / total})` }}
            />
          </div>
        </div>

        <Group group="details" title={t('checklist.detailsTitle')} rows={detailRows} general={list.details.generalGuidance} sourceUrl={route.source.url} baseDelay={0} />
        <Group group="documents" title={t('checklist.documentsTitle')} rows={docRows} general={list.documents.generalGuidance} sourceUrl={route.source.url} baseDelay={detailRows.length * 60} />
       </div>
      </div>

      <div className="sticky bottom-0 z-10 border-t border-sand-300 bg-sand-100 pb-[env(safe-area-inset-bottom)] print:hidden">
        <div className="container-page flex max-w-3xl flex-wrap justify-between gap-3 py-4 max-sm:[&>button]:flex-1">
          <Button variant="secondary" onClick={() => dispatch({ type: 'BACK_TO_DASHBOARD' })}>
            <ArrowLeft size={20} weight="regular" aria-hidden="true" className="rtl:rotate-180" />
            {t('checklist.back')}
          </Button>
          <Button onClick={() => dispatch({ type: 'CHECKLIST_CONTINUE' })}>
            {t('checklist.continue')}
            <ArrowRight size={20} weight="regular" aria-hidden="true" className="rtl:rotate-180" />
          </Button>
        </div>
      </div>
    </main>
  )
}
