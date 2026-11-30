// Pure helpers for the guided questions screen (ADR-019): which fields to ask, what to
// suggest, how an answer is checked and which reducer events store it.
// No React, no Node APIs. The rules themselves live in lib/checks (lengths, merge).
import { canonicalChoice, formFields, type FormDef, type FormField, type FormLang } from '../ai/forms'
import { check as lengthCheck } from '../checks/lengths'
import type { FieldValue } from '../checks/merge'
import { toDigits } from '../checks/numbers'
import { FALLBACK_FORM_ID, type ComplaintRoute } from '../complaints'
import type { AppMode, CitizenProfile, StateEvent } from '../state/reducer'
import { letterPrefill } from './workspaceLogic'

type Values = Record<string, FieldValue>

/** Optional fields asked after the required ones (enough for every field of the letter's header and closing). */
export const MAX_OPTIONAL = 4

/**
 * The basic questions for a form: every required short field in form order, then up to
 * MAX_OPTIONAL optional ones. The long description is never asked: it is written from the
 * story on the form screen.
 */
export function questionFields(form: FormDef): FormField[] {
  const short = formFields(form).filter((f) => f.type !== 'longtext')
  return [...short.filter((f) => f.required), ...short.filter((f) => !f.required).slice(0, MAX_OPTIONAL)]
}

/** Where the questions (re)open: the first one not yet confirmed, else the last one. */
export function firstOpen(fields: FormField[], values: Values): number {
  const i = fields.findIndex((f) => values[f.key]?.status !== 'ok')
  return i >= 0 ? i : Math.max(0, fields.length - 1)
}

/** Asked questions not yet confirmed (the "answer the skipped questions" shortcut). */
export function openCount(fields: FormField[], values: Values): number {
  return fields.filter((f) => values[f.key]?.status !== 'ok').length
}

export interface Suggestion {
  value: string
  /** Settings profile, or the chosen route's own data (the letter's addressee). */
  source: 'profile' | 'route'
}

// ponytail: profile → field by key name; add a key here when a form names the same thing differently.
const PROFILE_KEYS: Record<string, keyof CitizenProfile> = {
  applicant_name: 'name',
  consumer_name: 'name',
  mobile: 'mobile',
  district: 'district',
  address: 'address',
}

/**
 * Editable suggestions from Settings and route data, never from the story. Nothing is
 * stored until the user presses Next on that question. Writer mode uses only the name of
 * the person the complaint is for, never the writer's own details.
 */
export function profileSuggestions(o: {
  form: FormDef
  route?: Pick<ComplaintRoute, 'authority'>
  formLang: FormLang
  mode: AppMode
  profile: CitizenProfile
  onBehalfOf?: string
}): Record<string, Suggestion> {
  const out: Record<string, Suggestion> = {}
  const fields = formFields(o.form)
  if (o.form.id === FALLBACK_FORM_ID) {
    if (!o.route) return out
    const profile = o.mode === 'writer' ? {} : o.profile
    const pre = letterPrefill({ route: o.route, formLang: o.formLang, mode: o.mode, profile, onBehalfOf: o.onBehalfOf, fields })
    for (const [key, v] of Object.entries(pre)) out[key] = { value: v.value, source: key === 'addressee' ? 'route' : 'profile' }
    return out
  }
  for (const field of fields) {
    const from = PROFILE_KEYS[field.key]
    if (!from) continue
    const raw = o.mode === 'writer' ? (from === 'name' ? o.onBehalfOf : undefined) : o.profile[from]
    let value = raw?.trim() ?? ''
    if (value === '') continue
    if (field.type === 'choice') value = canonicalChoice(field, value, o.formLang) ?? ''
    if (field.type === 'digits') value = toDigits(value) ?? value
    if (value !== '') out[field.key] = { value, source: 'profile' }
  }
  return out
}

/** What the input starts with: the stored value, else the suggestion. A date input takes only YYYY-MM-DD. */
export function initialAnswer(field: FormField, stored: FieldValue | undefined, suggestion: Suggestion | undefined): string {
  const value = stored?.value || suggestion?.value || ''
  if (field.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(value)) return ''
  return value
}

/** Story values the questions will ask about stay "check this" until the user confirms each one. */
export function holdForConfirm(values: Values, keys: string[]): Values {
  return Object.fromEntries(
    Object.entries(values).map(([k, v]) => [k, keys.includes(k) && v.status === 'ok' ? { ...v, status: 'unsure' as const } : v]),
  )
}

export type AnswerCheck =
  | { ok: true; value: string }
  | { ok: false; error: 'empty' | 'choice' | 'digits' }
  | { ok: false; error: 'length'; got: number; want: number }

/** Digits typed so far, as the length rule counts them (the live "7 of 10"). */
export function digitCount(raw: string): number {
  return (toDigits(raw) ?? raw.replace(/\D/g, '')).length
}

/** Check a typed or chosen answer; a digits answer must pass the field's length rule (FR-18). */
export function checkAnswer(field: FormField, raw: string, lang: FormLang): AnswerCheck {
  const text = raw.trim()
  if (text === '') return { ok: false, error: field.type === 'choice' ? 'choice' : 'empty' }
  if (field.type === 'choice') {
    const value = canonicalChoice(field, text, lang)
    return value ? { ok: true, value } : { ok: false, error: 'choice' }
  }
  if (field.type === 'digits') {
    const value = toDigits(text) ?? text
    const counted = lengthCheck(value, field)
    if (counted.ok) return { ok: true, value }
    return counted.want !== null ? { ok: false, error: 'length', got: counted.got, want: counted.want } : { ok: false, error: 'digits' }
  }
  return { ok: true, value: text }
}

/**
 * The events that store a checked answer: CORRECTION when it differs from the stored value
 * (merge rules keep the previous one), then CONFIRM, because pressing Next on it is the
 * user's explicit confirmation.
 */
export function answerEvents(field: FormField, stored: FieldValue | undefined, value: string): StateEvent[] {
  const events: StateEvent[] = []
  if (stored?.value !== value) events.push({ type: 'CORRECTION', fieldKey: field.key, value })
  events.push({ type: 'CONFIRM', fieldKey: field.key })
  return events
}
