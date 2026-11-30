// Pure helpers for the Workspace screen. No React, no Node APIs.
import { fieldLabel, formFields, type FormDef, type FormField, type FormLang } from '../ai/forms'
import {
  documentKey,
  type Channel,
  type ChecklistDocument,
  type ChecklistState,
  type ComplaintRoute,
  type RouteChecklist,
} from '../complaints'
import type { Locales } from '../i18n'
import type { CitizenProfile } from '../state/reducer'
import type { FieldValue } from '../checks/merge'
import { check as lengthCheck } from '../checks/lengths'

type Values = Record<string, FieldValue>

/** Keys whose value or status differs between two value maps. */
export function changedKeys(prev: Values, next: Values): string[] {
  return Object.keys(next).filter(
    (key) => next[key].value !== prev[key]?.value || next[key].status !== prev[key]?.status,
  )
}

/** Field keys named by server warnings of one kind, e.g. "length:mobile:9/10". */
export function warningKeys(warnings: string[] | undefined, kind: string): string[] {
  return (warnings ?? [])
    .filter((w) => w.startsWith(`${kind}:`))
    .map((w) => w.split(':')[1])
}

/**
 * Keys a spoken "yes" may confirm: changed, holding a value, and not flagged
 * by a length warning (those were read back as "say it again", not "is it right").
 */
export function confirmableKeys(changed: string[], next: Values, warnings: string[] | undefined): string[] {
  const blocked = new Set(warningKeys(warnings, 'length'))
  return changed.filter((key) => next[key]?.value !== '' && next[key]?.status !== 'missing' && !blocked.has(key))
}

/** The form's longtext field (the description), if any. */
export function longtextField(form: FormDef): FormField | undefined {
  return formFields(form).find((field) => field.type === 'longtext')
}

/** Required fields not yet ok (the next-ask rule), or with no value at all (FR-30 print check). */
export function unresolvedRequired(form: FormDef, values: Values, emptyOnly = false): FormField[] {
  return formFields(form).filter((field) => {
    if (field.required !== true) return false
    const v = values[field.key]
    return emptyOnly ? v === undefined || v.value.trim() === '' : v === undefined || v.status !== 'ok'
  })
}

type Translate = (key: 'readback.printConfirm' | 'readback.printConfirmMany', params: Record<string, string | number>) => string

/** FR-30 print confirmation: singular template for one gap, plural for several. */
export function printConfirmText(t: Translate, labels: string[]): string {
  return labels.length === 1
    ? t('readback.printConfirm', { label: labels[0] })
    : t('readback.printConfirmMany', { count: labels.length, labels: labels.join(', ') })
}

/** Keys whose current value passes the length check (FR-18): only these may become ok by a spoken "yes". */
export function lengthSafeKeys(keys: string[], values: Values, form: FormDef): string[] {
  const fields = formFields(form)
  return keys.filter((key) => {
    const field = fields.find((f) => f.key === key)
    return field !== undefined && lengthCheck(values[key]?.value ?? '', field).ok
  })
}

// ---- chat-style workspace helpers ----------------------------------------------

export type StepKey = 'understand' | 'choose' | 'fill' | 'describe'
export type StepState = 'done' | 'active' | 'pending'

/** Step trail: the first `done` steps are ticked, the next one is running, the rest wait. */
export function stepStates(keys: StepKey[], done: number): Array<{ key: StepKey; state: StepState }> {
  return keys.map((key, i) => ({ key, state: i < done ? 'done' : i === done ? 'active' : 'pending' }))
}

export type Confidence = 'high' | 'mid' | 'low'

/** Confidence in words, never only a number. */
export function confidenceLevel(confidence: number): Confidence {
  return confidence >= 0.8 ? 'high' : confidence >= 0.5 ? 'mid' : 'low'
}

/** Keys filled for the first time vs. keys that replaced an earlier value (merge rule: newest wins, previous kept). */
export function splitChanges(keys: string[], next: Values): { added: string[]; replaced: string[] } {
  const replaced = keys.filter((k) => next[k]?.previous !== undefined)
  return { added: keys.filter((k) => !replaced.includes(k) && next[k]?.value !== ''), replaced }
}

export type QuickReply = 'yes' | 'undo' | 'preview' | 'sample'

/** Which quick replies sit under the last assistant message. Form choices live in the suggestions message. */
export function quickReplies(o: {
  screen: string
  busy: boolean
  hasPending: boolean
  canUndo: boolean
  firstTurn: boolean
}): QuickReply[] {
  if (o.busy) return []
  if (o.screen === 'listening') return o.firstTurn ? ['sample'] : []
  if (o.screen === 'filling') return [...(o.hasPending ? (['yes'] as const) : []), ...(o.canUndo ? (['undo'] as const) : []), 'preview']
  if (o.screen === 'describing') return ['preview']
  return []
}

/** Why a field needs attention, in order of seriousness. Null when it needs none. */
export function fieldConcern(
  field: FormField,
  value: FieldValue | undefined,
): { kind: 'length'; got: number; want: number } | { kind: 'replaced' | 'unsure' | 'missing' } | null {
  if (!value || value.value === '') return field.required ? { kind: 'missing' } : null
  const counted = lengthCheck(value.value, field)
  if (!counted.ok && counted.want !== null) return { kind: 'length', got: counted.got, want: counted.want }
  if (value.status === 'unsure') return { kind: value.previous !== undefined ? 'replaced' : 'unsure' }
  return null
}

// ---- complaint flow helpers (checklist, next steps, letter) ------------------------------

/** Ticked items over all items shown on the checklist screen. */
export function checklistProgress(
  list: RouteChecklist,
  ticks: ChecklistState | undefined,
): { done: number; total: number } {
  const details = list.details.items.filter((item) => ticks?.details[item.key] === true).length
  const documents = list.documents.items.filter((_, i) => ticks?.documents[documentKey(i)] === true).length
  return { done: details + documents, total: list.details.items.length + list.documents.items.length }
}

const CHANNEL_ORDER: Channel['type'][] = ['online', 'app', 'whatsapp', 'helpline', 'email', 'office', 'post']

/** Where-to-go order: self-service first, in-person last. Stable within a type; the input is not changed. */
export function orderChannels(channels: readonly Channel[]): Channel[] {
  return channels
    .map((channel, i) => ({ channel, i }))
    .sort((a, b) => CHANNEL_ORDER.indexOf(a.channel.type) - CHANNEL_ORDER.indexOf(b.channel.type) || a.i - b.i)
    .map((x) => x.channel)
}

/** Digits and a leading + only: what a tel: link needs. The text shown stays as printed. */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}

/** Labels of the documents the citizen ticked, in list order. */
export function tickedDocuments(
  documents: readonly ChecklistDocument[],
  ticks: ChecklistState | undefined,
  lang: Locales,
): string[] {
  return documents.flatMap((doc, i) => (ticks?.documents[documentKey(i)] === true ? [doc.label[lang]] : []))
}

/**
 * Values for the complaint letter taken from settings and route data, never from the story.
 * Always 'unsure' (the screen shows "check this"): nobody has confirmed them yet.
 * Writer mode uses the applicant named for this complaint, never the writer's own details.
 */
export function letterPrefill(o: {
  route: Pick<ComplaintRoute, 'authority'>
  formLang: FormLang
  mode: 'citizen' | 'writer'
  profile: CitizenProfile
  onBehalfOf?: string
  fields: FormField[]
}): Values {
  const out: Values = {}
  const put = (key: string, value: string) => {
    const field = o.fields.find((f) => f.key === key)
    const v = value.trim()
    if (!field || v === '' || (field.maxLength !== undefined && v.length > field.maxLength)) return
    out[key] = { value: v, status: 'unsure' }
  }
  put('addressee', o.route.authority.name[o.formLang])
  const p = o.profile
  const name = o.mode === 'writer' ? o.onBehalfOf : p.name
  const rest = o.mode === 'writer' ? [] : [p.address, p.district, p.mobile]
  if (name?.trim()) put('closing', [name, ...rest].filter((x) => x && x.trim() !== '').join(', '))
  return out
}

/** Add prefill only where the form has no value yet. `keys` lists what was added. */
export function applyPrefill(values: Values, prefill: Values): { values: Values; keys: string[] } {
  const keys = Object.keys(prefill).filter((k) => (values[k]?.value ?? '').trim() === '')
  return { values: { ...values, ...Object.fromEntries(keys.map((k) => [k, prefill[k]])) }, keys }
}

// Tamil headings are drafts awaiting a fluent reviewer (README).
const LETTER_HEADINGS: Record<FormLang, { to: string; subject: string }> = {
  hi: { to: 'सेवा में', subject: 'विषय' },
  en: { to: 'To', subject: 'Subject' },
  ta: { to: 'பெறுநர்', subject: 'பொருள்' },
}

/** Plain text of the finished letter (or form) for the clipboard. Empty values are left out. */
export function letterText(form: FormDef, values: Values, lang: FormLang): string {
  const v = (key: string) => (values[key]?.value ?? '').trim()
  if (form.id === 'fallback_letter') {
    const blocks: string[] = []
    const head = LETTER_HEADINGS[lang]
    if (v('addressee')) blocks.push(`${head.to},\n${v('addressee')}`)
    if (v('subject')) blocks.push(`${head.subject}: ${v('subject')}`)
    if (v('salutation')) blocks.push(`${v('salutation')},`)
    for (const key of ['paragraph_who', 'paragraph_what', 'paragraph_request']) if (v(key)) blocks.push(v(key))
    if (v('closing')) blocks.push(v('closing'))
    return blocks.join('\n\n')
  }
  return formFields(form)
    .filter((f) => v(f.key) !== '')
    .map((f) => `${fieldLabel(f, lang)}: ${v(f.key)}`)
    .join('\n')
}
