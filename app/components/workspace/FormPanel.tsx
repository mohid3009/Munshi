'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, PencilSimple, WarningCircle, X } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { fieldConcern } from '@/lib/app/workspaceLogic'
import { fieldLabel, textIn, type FormDef, type FormLang, type FormField, type FormSection } from '@/lib/ai/forms'
import type { FieldValue } from '@/lib/checks/merge'
import { spacedDigits } from '@/lib/readback/templates'
import { Button } from '../ui/Button'
import { Chip } from '../ui/Chip'

interface Props {
  form: FormDef
  values: Record<string, FieldValue>
  nextAsk: string | null
  /** Keys filled by the latest reply: revealed one after another and marked New. */
  newKeys: string[]
  /** Fields are editable only while the reducer accepts CORRECTION (filling). */
  editable: boolean
  onSave: (field: FormField, value: string) => void
  onConfirm: (key: string) => void
  /** The plain complaint letter: shown as a letter to the route's authority instead of a form name. */
  letter?: { title: string; to: string }
}

const CONTROL =
  'focus-ring w-full rounded-lg border border-stone-500 bg-paper px-4 py-2 text-base text-charcoal-900 transition-colors duration-200 ease-munshi hover:border-charcoal-600 focus:border-brand'

function shown(field: FormField, value: string, lang: FormLang): string {
  if (field.type === 'choice') {
    const option = field.options?.find((o) => o.value === value)
    return option ? textIn(option.label, lang) : value
  }
  return value
}

function Row({
  field,
  value,
  isNext,
  newOrder,
  editable,
  onSave,
  onConfirm,
}: {
  field: FormField
  value: FieldValue | undefined
  isNext: boolean
  /** Position among the newly filled fields, or -1. */
  newOrder: number
  editable: boolean
  onSave: (field: FormField, value: string) => void
  onConfirm: (key: string) => void
}) {
  const { t, settings } = useApp()
  const lang = settings.formLang
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const status = value?.status ?? 'missing'
  const label = fieldLabel(field, lang)
  const inputId = `edit-${field.key}`
  const statusText = status === 'ok' ? t('form.statusOk') : status === 'unsure' ? t('workspace.statusCheck') : t('form.statusMissing')
  const found = fieldConcern(field, value)
  const concern = found?.kind === 'missing' && !editable ? null : found // no "missing" notes while a fill runs
  const alarm = concern?.kind === 'length' ? 'border border-missing bg-missing-soft' : concern && concern.kind !== 'missing' ? 'border border-unsure bg-unsure-soft' : ''
  const reveal = newOrder >= 0 ? ({ '--d': `${newOrder * 120}ms` } as React.CSSProperties) : undefined

  const editRef = useRef<HTMLButtonElement>(null)
  const refocus = useRef(false)
  // Return focus to the Edit button once the editor has closed.
  useEffect(() => {
    if (!editing && refocus.current) {
      refocus.current = false
      editRef.current?.focus()
    }
  }, [editing])
  // The panel went read-only (a fill started): close any open editor.
  useEffect(() => {
    if (!editable) setEditing(false)
  }, [editable])

  function begin() {
    setDraft(value?.value ?? '')
    setEditing(true)
  }
  function close() {
    refocus.current = true
    setEditing(false)
  }
  function save() {
    onSave(field, draft)
    close()
  }

  return (
    <li className={`flex flex-col gap-2 py-4 transition-colors duration-300 ease-munshi ${alarm ? `-mx-3 rounded-lg px-3 ${alarm}` : isNext ? '-mx-3 rounded-lg border border-brand bg-sand-200 px-3' : ''}`} data-field={field.key}>
      <div className="flex items-start justify-between gap-3">
        <p lang={lang} className="min-w-0 flex-1 text-label font-semibold text-charcoal-600">
          {label}
          {' · '}
          {field.required ? t('form.fieldRequired') : t('form.fieldOptional')}
        </p>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          {newOrder >= 0 ? (
            <span className="animate-settle rounded-lg border border-tertiary bg-tertiary-soft px-2 py-0.5 text-label font-semibold text-tertiary-strong">{t('workspace.newMarker')}</span>
          ) : null}
          <Chip status={status}>{statusText}</Chip>
        </div>
      </div>
      {isNext ? (
        <span className="inline-flex items-center gap-1 text-label font-semibold text-brand">
          <ArrowRight size={16} weight="regular" aria-hidden="true" className="rtl:rotate-180" />
          {t('workspace.nextField')}
        </span>
      ) : null}
      {!editing ? (
        <div className={`min-w-0 ${newOrder >= 0 ? 'ws-reveal' : ''}`} style={reveal}>
          {value && value.value !== '' ? (
            field.type === 'digits' ? (
              <>
                <p aria-hidden="true" className="break-words text-body-lg tracking-widest tabular-nums">
                  {value.value}
                </p>
                <p className="sr-only">{spacedDigits(value.value)}</p>
              </>
            ) : (
              <p lang={lang} className="break-words text-body-lg font-medium">
                {shown(field, value.value, lang)}
              </p>
            )
          ) : (
            <p className="text-body text-charcoal-600">{t('workspace.fieldEmpty')}</p>
          )}
          {value?.previous !== undefined ? (
            <p className="text-label text-charcoal-600">
              {t('workspace.previousValue', { value: '' })}
              <s>{value.previous}</s>
            </p>
          ) : null}
          {value && value.value !== '' && value.heard ? (
            <p className="break-words text-label text-charcoal-600">{t('workspace.fromHeard', { text: value.heard })}</p>
          ) : null}
          {concern ? (
            <p className={`mt-1 flex items-start gap-1.5 text-body font-medium ${concern.kind === 'missing' ? 'text-charcoal-600' : concern.kind === 'length' ? 'text-missing' : 'text-unsure'}`}>
              <WarningCircle size={20} weight="regular" aria-hidden="true" className="mt-0.5 shrink-0" />
              <span>
                {concern.kind === 'length'
                  ? t('workspace.whyLength', { got: concern.got, want: concern.want })
                  : concern.kind === 'replaced'
                    ? t('workspace.whyReplaced')
                    : concern.kind === 'unsure'
                      ? t('workspace.whyUnsure')
                      : t('workspace.whyMissing')}
              </span>
            </p>
          ) : null}
        </div>
      ) : null}

      {editing ? (
        <div data-field-edit className="flex flex-col gap-2">
          <label htmlFor={inputId} lang={lang} className="text-label font-medium">
            {label}
          </label>
          {field.type === 'longtext' ? (
            <textarea id={inputId} rows={5} maxLength={field.maxLength} value={draft} onChange={(e) => setDraft(e.target.value)} className={`${CONTROL} min-h-32`} autoFocus />
          ) : field.type === 'choice' ? (
            <select id={inputId} value={draft} onChange={(e) => setDraft(e.target.value)} className={`${CONTROL} min-h-12`} autoFocus>
              <option value="" disabled />
              {field.options?.map((o) => (
                <option key={o.value} value={o.value}>
                  {textIn(o.label, lang)}
                </option>
              ))}
            </select>
          ) : (
            <input
              id={inputId}
              value={draft}
              inputMode={field.type === 'digits' ? 'numeric' : undefined}
              maxLength={field.type === 'digits' ? field.length : field.maxLength}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                // preventDefault: focus returns to the Edit button, which must not also receive this Enter.
                if (e.key === 'Enter') {
                  e.preventDefault()
                  save()
                }
                if (e.key === 'Escape') close()
              }}
              className={`${CONTROL} min-h-12`}
              autoFocus
            />
          )}
          <div className="flex flex-wrap gap-2">
            <Button onClick={save} disabled={draft.trim() === ''}>
              <Check size={20} weight="regular" aria-hidden="true" />
              {t('setup.save')}
            </Button>
            <Button variant="secondary" onClick={close}>
              <X size={20} weight="regular" aria-hidden="true" />
              {t('ask.cancel')}
            </Button>
          </div>
        </div>
      ) : editable ? (
        <div className="flex flex-wrap gap-2">
          <Button ref={editRef} variant="secondary" onClick={begin} aria-label={t('workspace.editField', { label })}>
            <PencilSimple size={20} weight="regular" aria-hidden="true" />
            {t('workspace.edit')}
          </Button>
          {status === 'unsure' && concern?.kind !== 'length' ? (
            <Button variant="secondary" onClick={() => {
                onConfirm(field.key)
                editRef.current?.focus() // the Confirm button is about to disappear
              }} aria-label={t('workspace.confirmField', { label })}>
              <Check size={20} weight="regular" aria-hidden="true" />
              {t('workspace.confirm')}
            </Button>
          ) : null}
        </div>
      ) : null}
    </li>
  )
}

/** Sections, field rows and status badges (icon + text, never colour alone). */
export function FormPanel({ form, values, nextAsk, newKeys, editable, onSave, onConfirm, letter }: Props) {
  const { t, settings, lang: uiLang } = useApp()
  const lang = settings.formLang
  const sections: FormSection[] = form.sections ?? [{ title: form.name, fields: form.blocks ?? [] }]
  return (
    <section id="workspace-form" aria-labelledby="form-title" className="panel scroll-mt-4">
      <span aria-hidden="true" className="animate-rule-in mb-3 block h-1 w-12 rounded-lg bg-charcoal-900" />
      <h2 id="form-title" className="text-h3 font-semibold">
        {letter ? (
          letter.title
        ) : (
          <>
            {t('workspace.formTitle')}: <span lang={lang}>{textIn(form.name, lang)}</span>
          </>
        )}
      </h2>
      {letter ? (
        <p lang={uiLang} className="mt-1 text-body text-charcoal-600">
          {t('workspace.letterTo')}: {letter.to}
        </p>
      ) : null}
      {form.source && !form.source.verified ? (
        <p className="mt-1 text-label text-charcoal-600">{t('form.modelledBadge')}</p>
      ) : null}
      {sections.map((section, i) => (
        <div key={i} className="mt-6 first:mt-4">
          <h3 lang={lang} className="border-b border-charcoal-900 pb-2 text-body font-semibold text-brand">
            {textIn(section.title, lang)}
          </h3>
          <ul className="flex flex-col divide-y divide-sand-300">
            {section.fields.map((field) => (
              <Row
                key={field.key}
                field={field}
                value={values[field.key]}
                isNext={nextAsk === field.key}
                newOrder={newKeys.indexOf(field.key)}
                editable={editable}
                onSave={onSave}
                onConfirm={onConfirm}
              />
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
