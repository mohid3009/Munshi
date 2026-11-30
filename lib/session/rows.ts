// Pure mapping from a stored session to a Today-list row (PRD FR-34).
import { getForm, textIn, type FormLang } from '../ai/forms'
import type { SessionRecord } from '../state/reducer'

const NAME_KEYS = ['applicant_name', 'consumer_name', 'member_name'] as const

export interface SessionRow {
  id: string
  /** Villager name when dictated, else null (the UI shows a placeholder). */
  name: string | null
  /** Form name in the form language, null until a form is chosen. */
  formName: string | null
  status: SessionRecord['status']
  createdAt: string
}

export function sessionToRow(s: SessionRecord, formLang: FormLang): SessionRow {
  const key = NAME_KEYS.find((k) => s.values[k]?.value?.trim())
  return {
    id: s.id,
    name: key ? s.values[key].value.trim() : null,
    formName: s.formId ? (() => { const f = getForm(s.formId); return f ? textIn(f.name, formLang) : null })() : null,
    status: s.status,
    createdAt: s.createdAt,
  }
}
