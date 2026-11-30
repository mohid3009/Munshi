'use client'
// The guided questions (ADR-019): after the checklist, the form's basic fields are asked one
// at a time. Answers are stored with the form's own events (CORRECTION, then CONFIRM when
// the user presses Next), so the merge and length rules are the ones the form uses. The
// step index is local state: steps never add browser history entries.
import '../../workspace.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CircleNotch } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { TIMEOUT_MS, sampleOn } from '@/lib/app/useWorkspace'
import { applyPrefill } from '@/lib/app/workspaceLogic'
import {
  answerEvents,
  checkAnswer,
  digitCount,
  firstOpen,
  holdForConfirm,
  initialAnswer,
  profileSuggestions,
  questionFields,
} from '@/lib/app/questions'
import { fieldLabel, getForm, textIn } from '@/lib/ai/forms'
import type { FillResponse } from '@/lib/ai/schemas'
import { getRoute } from '@/lib/complaints'
import { Button } from '../ui/Button'

const CONTROL =
  'focus-ring w-full rounded-lg border border-stone-500 bg-paper px-4 py-3 text-body-lg text-charcoal-900 transition-colors duration-200 ease-munshi hover:border-charcoal-600 focus:border-brand aria-[invalid=true]:border-missing'

/** Up to this many options show as radio buttons; longer lists (e.g. districts) use a select. */
const MAX_RADIOS = 8

export function Questions() {
  const { t, lang, state, dispatch, settings, getState, health } = useApp()
  const session = state.session
  const form = session?.formId ? getForm(session.formId) : undefined
  const route = session?.routeId ? getRoute(session.routeId) : undefined
  const formLang = settings.formLang
  const fields = useMemo(() => (form ? questionFields(form) : []), [form])
  const suggestions = useMemo(
    () =>
      form
        ? profileSuggestions({ form, route, formLang, mode: state.mode, profile: settings.citizenProfile, onBehalfOf: session?.onBehalfOf })
        : {},
    [form, route, formLang, state.mode, settings.citizenProfile, session?.onBehalfOf],
  )

  const [step, setStep] = useState(() => firstOpen(fields, session?.values ?? {}))
  const [dir, setDir] = useState<'forward' | 'back'>('forward')
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  const focusRef = useRef<HTMLInputElement & HTMLSelectElement>(null)

  // Once per complaint, read the story with the existing /api/fill (server checks intact) so
  // the questions only need confirming. Any failure, or no AI key, means plain questions.
  useEffect(() => {
    const s = getState().session
    const demo = sampleOn()
    if (!s?.formId || s.story.trim() === '' || Object.keys(s.values).length > 0) return
    if (!demo && health.loaded && !health.llm) return
    const formId = s.formId
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
    setReading(true)
    fetch('/api/fill', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: s.story, formId, values: {}, uiLang: lang, formLang, demo }),
      signal: ctrl.signal,
    })
      .then((res) => (res.ok ? (res.json() as Promise<FillResponse>) : null))
      .then((data) => {
        const now = getState()
        if (!data?.values || now.screen !== 'questions' || now.session?.id !== s.id || !now.session) return
        // Asked values stay "check this" until confirmed; answers already given are kept.
        const held = holdForConfirm(data.values, fields.map((f) => f.key))
        dispatch({ type: 'FILL_OK', values: applyPrefill(now.session.values, held).values, formId })
      })
      .catch(() => {})
      .finally(() => {
        clearTimeout(timer)
        if (!ctrl.signal.aborted || ctrl.signal.reason !== 'unmount') setReading(false)
      })
    return () => ctrl.abort('unmount')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Focus lands on the answer at every step.
  useEffect(() => {
    focusRef.current?.focus({ preventScroll: true })
  }, [step])

  if (!session || !form) return null
  const total = fields.length
  const field = fields[Math.min(step, total - 1)]
  const values = session.values
  const stored = field ? values[field.key] : undefined
  const suggestion = field ? suggestions[field.key] : undefined
  const touched = field ? drafts[field.key] !== undefined : false
  const draft = field ? (drafts[field.key] ?? initialAnswer(field, stored, suggestion)) : ''
  const label = field ? fieldLabel(field, formLang) : ''
  const progress = t('questions.progress', { n: Math.min(step, total - 1) + 1, total })

  let evidence: string | null = null
  if (field && !touched && draft !== '') {
    if (stored?.value === draft && stored.status !== 'ok' && stored.heard) evidence = t('questions.fromStory', { text: stored.heard })
    else if (!stored?.value && suggestion?.value === draft) evidence = t(suggestion.source === 'route' ? 'questions.fromRoute' : 'questions.fromProfile')
  }

  const hint = !field
    ? ''
    : field.type === 'digits'
      ? t('questions.askDigits')
      : field.type === 'choice'
        ? t('questions.askChoice')
        : field.type === 'date'
          ? t('questions.askDate')
          : t('questions.askText')

  function go(next: number) {
    setError(null)
    setDir(next < step ? 'back' : 'forward')
    if (next >= total) dispatch({ type: 'QUESTIONS_DONE' })
    else if (next < 0) {
      const s = getState().session
      if (s) dispatch({ type: 'NAVIGATE', target: 'checklist', session: s })
    } else setStep(next)
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!field) return go(total)
    const checked = checkAnswer(field, draft, formLang)
    if (!checked.ok) {
      setError(
        checked.error === 'length'
          ? t('workspace.whyLength', { got: checked.got, want: checked.want })
          : checked.error === 'choice'
            ? t('questions.errChoose')
            : checked.error === 'digits'
              ? t('questions.askDigits')
              : t('questions.errEmpty'),
      )
      focusRef.current?.focus()
      return
    }
    for (const event of answerEvents(field, getState().session?.values[field.key], checked.value)) dispatch(event)
    go(step + 1)
  }

  function setDraft(value: string) {
    if (!field) return
    setDrafts((d) => ({ ...d, [field.key]: value }))
    if (error) setError(null)
  }

  const describedBy = ['q-hint', evidence ? 'q-source' : '', field?.type === 'digits' && field.length ? 'q-count' : '', error ? 'q-error' : '']
    .filter(Boolean)
    .join(' ')
  const radios = field?.type === 'choice' && (field.options?.length ?? 0) <= MAX_RADIOS

  return (
    <main id="main-content" data-screen={state.screen} className="flex flex-1 flex-col">
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
        <div className="container-page flex max-w-2xl! flex-1 flex-col py-6 md:py-10">
          <div className="panel flex flex-col gap-6">
            <header className="flex flex-col gap-2">
              <p className="eyebrow">{t('questions.eyebrow')}</p>
              <h1 tabIndex={-1} className="text-h1 font-semibold outline-none">
                {t('questions.title')}
              </h1>
              {route ? (
                <p lang={lang} className="text-body-lg text-charcoal-600">
                  {route.titles[lang]}
                </p>
              ) : null}
              <p className="text-body">{t('questions.intro')}</p>
            </header>

            <div>
              <p className="text-body font-semibold">{progress}</p>
              <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-lg bg-sand-300">
                <div
                  className="h-full origin-left rounded-lg bg-tertiary transition-transform duration-300 ease-munshi rtl:origin-right"
                  style={{ transform: `scaleX(${total === 0 ? 1 : (Math.min(step, total - 1) + 1) / total})` }}
                />
              </div>
              <p className="sr-only" aria-live="polite">
                {field ? `${progress}: ${label}` : ''}
              </p>
            </div>

            {reading ? (
              <p role="status" className="flex items-center gap-2 text-body text-charcoal-600">
                <CircleNotch size={20} weight="regular" aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
                {t('questions.reading')}
              </p>
            ) : null}

            {field ? (
              <div key={field.key} data-dir={dir} className="q-step flex min-w-0 flex-col gap-3">
                {radios ? (
                  <fieldset aria-describedby={describedBy} className="min-w-0 border-0 p-0">
                    <legend lang={formLang} className="mb-1 text-h2 font-semibold">
                      {label}
                    </legend>
                    <p id="q-hint" className="mb-3 text-body text-charcoal-600">
                      {hint}
                    </p>
                    <div className="flex flex-col divide-y divide-sand-300 border-y border-sand-300">
                      {field.options!.map((o, i) => (
                        <label key={o.value} className="flex min-h-12 cursor-pointer items-center gap-3 py-2">
                          <input
                            ref={(draft === '' ? i === 0 : draft === o.value) ? focusRef : undefined}
                            type="radio"
                            name={`q-${field.key}`}
                            value={o.value}
                            checked={draft === o.value}
                            onChange={() => setDraft(o.value)}
                            aria-invalid={error ? true : undefined}
                            className="focus-ring size-6 shrink-0 accent-tertiary"
                          />
                          <span lang={formLang} className="text-body-lg">
                            {textIn(o.label, formLang)}
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ) : (
                  <>
                    <label htmlFor="q-input" lang={formLang} className="text-h2 font-semibold">
                      {label}
                    </label>
                    <p id="q-hint" className="text-body text-charcoal-600">
                      {hint}
                    </p>
                    {field.type === 'choice' ? (
                      <select
                        id="q-input"
                        ref={focusRef}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        aria-describedby={describedBy}
                        aria-invalid={error ? true : undefined}
                        className={`${CONTROL} min-h-12`}
                      >
                        <option value="" />
                        {field.options?.map((o) => (
                          <option key={o.value} value={o.value} lang={formLang}>
                            {textIn(o.label, formLang)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="q-input"
                        ref={focusRef}
                        type={field.type === 'date' ? 'date' : 'text'}
                        inputMode={field.type === 'digits' ? 'numeric' : undefined}
                        autoComplete="off"
                        maxLength={field.type === 'text' ? field.maxLength : undefined}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        aria-describedby={describedBy}
                        aria-invalid={error ? true : undefined}
                        className={`${CONTROL} min-h-12 ${field.type === 'digits' ? 'tracking-widest tabular-nums' : ''}`}
                      />
                    )}
                  </>
                )}
                {field.type === 'digits' && field.length ? (
                  <p id="q-count" className="text-label text-charcoal-600 tabular-nums">
                    {t('questions.digitCount', { got: digitCount(draft), want: field.length })}
                  </p>
                ) : null}
                {evidence ? (
                  <p id="q-source" className="break-words text-body text-unsure">
                    {evidence}
                  </p>
                ) : null}
                {error ? (
                  <p id="q-error" role="alert" className="text-body font-medium text-missing">
                    {error}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="sticky bottom-0 z-10 border-t border-sand-300 bg-sand-100 pb-[env(safe-area-inset-bottom)] print:hidden">
          <div className="container-page flex max-w-2xl! flex-wrap items-center justify-between gap-3 py-4">
            <Button variant="secondary" onClick={() => go(step - 1)}>
              <ArrowLeft size={20} weight="regular" aria-hidden="true" className="rtl:rotate-180" />
              {t('questions.back')}
            </Button>
            <div className="flex flex-wrap gap-3 max-sm:w-full max-sm:[&>button]:flex-1">
              {field ? (
                <Button variant="ghost" onClick={() => go(step + 1)}>
                  {t('questions.skip')}
                </Button>
              ) : null}
              <Button type="submit">
                {step >= total - 1 ? t('questions.finish') : t('questions.next')}
                <ArrowRight size={20} weight="regular" aria-hidden="true" className="rtl:rotate-180" />
              </Button>
            </div>
          </div>
        </div>
      </form>
    </main>
  )
}
