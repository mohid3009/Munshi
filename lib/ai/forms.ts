// Form catalogue for the AI prompts and server checks (ADR-004, WP4 data).
// Reads the committed /forms JSON; never writes to it.
import { normaliseText } from '../checks/heard'
import electricityJson from '../../forms/electricity_bill_revision.json'
import fallbackJson from '../../forms/fallback_letter.json'
import jansunwaiJson from '../../forms/jansunwai_complaint.json'
import rationJson from '../../forms/ration_card_correction.json'

export type FormLang = 'hi' | 'en' | 'ta'

export const FORM_LANGS: readonly FormLang[] = ['hi', 'en', 'ta']

export function isFormLang(value: unknown): value is FormLang {
  return value === 'hi' || value === 'en' || value === 'ta'
}

/** Tamil is required on the letter every Tamil Nadu route uses, optional on the UP demo forms. */
export interface LocalisedText {
  hi: string
  en: string
  ta?: string
}

/**
 * Text in the form language. Missing Tamil falls back to English (never Hindi,
 * never empty); missing Hindi/English keep the old hi -> en order.
 */
export function localised(text: LocalisedText, lang: FormLang): { text: string; fellBack: boolean } {
  const own = text[lang]
  if (own) return { text: own, fellBack: false }
  return { text: (lang === 'ta' ? text.en : text.hi) || text.en || text.hi, fellBack: true }
}

export function textIn(text: LocalisedText, lang: FormLang): string {
  return localised(text, lang).text
}

export interface FormOption {
  value: string
  label: LocalisedText
}

export interface FormField {
  key: string
  label: LocalisedText
  type: 'text' | 'digits' | 'choice' | 'longtext' | 'date'
  required?: boolean
  length?: number
  maxLength?: number
  options?: FormOption[]
}

export interface FormSection {
  title: LocalisedText
  fields: FormField[]
}

export interface FormSource {
  url: string
  retrievedOn: string
  version: string
  verified: boolean
}

export interface OnlineGuideStep {
  title: LocalisedText
  detail: LocalisedText
}

export interface FormDef {
  id: string
  name: LocalisedText
  useWhen: LocalisedText
  submitTo?: LocalisedText
  sections?: FormSection[]
  /** The fallback letter uses blocks instead of sections (PRD 12.4). */
  blocks?: FormField[]
  documents?: LocalisedText[]
  /** ADR-004: where the form came from; verified:false means "modelled on". */
  source?: FormSource
  /** false while the Tamil text is an unreviewed draft. */
  taReviewed?: boolean
  filedOnline?: boolean
  portalUrl?: string
  onlineGuide?: OnlineGuideStep[]
}

export const FORMS: readonly FormDef[] = [
  jansunwaiJson,
  rationJson,
  electricityJson,
  fallbackJson,
] as unknown as FormDef[]

export function getForm(formId: string): FormDef | undefined {
  return FORMS.find((form) => form.id === formId)
}

/** Every field in form order; fallback-letter blocks are treated as optional. */
export function formFields(form: FormDef): FormField[] {
  if (form.sections) return form.sections.flatMap((section) => section.fields)
  return (form.blocks ?? []).map((field) => ({ ...field, required: field.required ?? false }))
}

export function fieldLabel(field: FormField, lang: FormLang): string {
  return textIn(field.label, lang)
}

/**
 * Map a model's choice value (canonical value or a localised label) to the
 * canonical option value; null when the value is not one of the options.
 */
export function canonicalChoice(field: FormField, value: string, lang: FormLang): string | null {
  const wanted = normaliseText(value)
  for (const option of field.options ?? []) {
    if (
      normaliseText(option.value) === wanted ||
      normaliseText(textIn(option.label, lang)) === wanted ||
      normaliseText(option.label.hi) === wanted ||
      normaliseText(option.label.en) === wanted ||
      (option.label.ta !== undefined && normaliseText(option.label.ta) === wanted)
    ) {
      return option.value
    }
  }
  return null
}
