// Prompts for /api/suggest and /api/fill (PRD 9.7 outline).
// The same system prompt and catalogue go first in every call so providers
// that cache prompts reuse them (ADR-002).
import type { Locales } from '../i18n'
import { FORMS, fieldLabel, formFields, type FormDef, type FormLang } from './forms'
import type { UiLang } from './schemas'

export const SUGGEST_MAX_TOKENS = 300
export const FILL_MAX_TOKENS = 1500

const LANG_NAMES: Record<UiLang | FormLang, string> = {
  hi: 'Hindi (Devanagari)',
  en: 'English',
  ur: 'Urdu',
  ta: 'Tamil',
}

function catalogue(): string {
  return FORMS.map(
    (form) =>
      `- id: ${form.id}\n  name: ${form.name.hi} / ${form.name.en}\n  use when: ${form.useWhen.en} (${form.useWhen.hi})`,
  ).join('\n')
}

export function suggestSystem(uiLang: UiLang): string {
  const replyLang = LANG_NAMES[uiLang]
  return [
    'You help an Indian petition writer pick the right government form.',
    'Forms catalogue (id and when to use):',
    catalogue(),
    '',
    'From the dictated story, return ONLY this JSON:',
    '{"suggestions": [{"formId": "...", "reason": "...", "confidence": 0.0}], "understood": "...", "facts": ["..."]}',
    'Rules:',
    '- At most 3 suggestions, best first, confidence 0 to 1.',
    '- reason and understood must be written in ' + replyLang + '.',
    '- facts: the recognisable facts you heard (names, numbers, places, dates), exactly as said.',
    '- When unsure, return an empty suggestions array. Never invent a form id.',
    '- never guess IDs, dates or numbers that were not said.',
  ].join('\n')
}

function fieldLines(form: FormDef, formLang: FormLang): string {
  return formFields(form)
    .map((field) => {
      const bits = [`key: ${field.key}`, `type: ${field.type}`, `label (${formLang}): ${fieldLabel(field, formLang)}`]
      if (field.type === 'digits' && typeof field.length === 'number') bits.push(`exact digit count: ${field.length}`)
      if (field.type === 'longtext' && field.maxLength) bits.push(`max characters: ${field.maxLength}`)
      if (field.options) bits.push(`options: ${field.options.map((o) => o.value).join(', ')}`)
      return `- ${bits.join('; ')}`
    })
    .join('\n')
}

const FILL_RULES = [
  'Extract field values ONLY from the dictated text.',
  '- heard must quote the exact source words from the text that the value came from.',
  '- Never infer IDs, account numbers or dates that were not said.',
  '- status "ok" when certain, "unsure" when uncertain, "missing" when the text does not state it (value "").',
  '- Return only the listed keys. Missing keys count as not stated.',
  '- digits fields: write the value as heard (words or digits); the server converts it.',
  '- longtext fields: write a formal description built ONLY from the facts stated in the text;',
  '  no repetition, no side remarks, no emotion, no new facts, within the character limit.',
].join('\n')

export function fillSystem(form: FormDef, formLang: FormLang): string {
  return [
    'You fill one Indian government form from a dictated story.',
    `Form: ${form.id} (${form.name.hi} / ${form.name.en})`,
    'Fields:',
    fieldLines(form, formLang),
    '',
    'Return ONLY this JSON:',
    '{"values": {"<key>": {"value": "...", "status": "ok|unsure|missing", "heard": "..."}}}',
    'Rules:',
    FILL_RULES,
    `- Write text values in ${LANG_NAMES[formLang]}.`,
  ].join('\n')
}

export function fillUser(text: string): string {
  return text
}

/** Corrective regeneration after the description check failed (FR-26). */
export function describeRetryUser(badNumbers: string[], facts: string[], maxLength: number): string {
  return [
    'Your description used numbers that were never said. The offending numbers: ' + badNumbers.join(', '),
    'Rewrite the description using ONLY these facts: ' + facts.join(' | '),
    `No new facts, no numbers outside the facts, at most ${maxLength} characters.`,
    'Return the same JSON shape: {"values": {"<key>": {"value": "...", "status": "...", "heard": "..."}}}',
  ].join('\n')
}

/** Lang helper for tests and the UI hint of which locales prompts cover. */
export function supportedLangs(): Locales[] {
  return ['hi', 'en', 'ur', 'ta']
}
