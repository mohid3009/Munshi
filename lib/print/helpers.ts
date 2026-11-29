// Pure helpers for the print preview (PRD FR-28..FR-30). No React.
import type { FormDef, FormField } from '../ai/forms'
import type { FieldValue } from '../checks/merge'

export type Values = Record<string, FieldValue>

/** Digits only, split into one cell per box; short values are padded with ''. */
export function chunkDigits(value: string, length?: number): string[] {
  const digits = value.replace(/\D/g, '')
  const n = length ?? digits.length
  return Array.from({ length: n }, (_, i) => digits[i] ?? '')
}

/**
 * The text a field shows: the stored value, or for a longtext field in a
 * sectioned form the formal description when nothing else was stored.
 */
export function fieldText(form: FormDef, field: FormField, values: Values, description: string | null): string {
  const own = values[field.key]?.value?.trim() ?? ''
  if (own) return own
  if (field.type === 'longtext' && form.sections) return description?.trim() ?? ''
  return ''
}

/** Required fields with no printable text (FR-30). */
export function missingRequired(
  form: FormDef,
  fields: FormField[],
  values: Values,
  description: string | null,
): FormField[] {
  return fields.filter((f) => f.required && fieldText(form, f, values, description) === '')
}

/** Screen-only flag: a value that exists but is not confirmed. */
export function isUnconfirmed(v: FieldValue | undefined): boolean {
  return !!v && v.value.trim() !== '' && v.status !== 'ok'
}

/** Canonical option value selected for a choice field ('' when none). */
export function selectedOption(field: FormField, values: Values): string {
  const raw = values[field.key]?.value?.trim() ?? ''
  return field.options?.some((o) => o.value === raw) ? raw : ''
}
