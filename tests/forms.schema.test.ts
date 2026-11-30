import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { UI_LANGS, getStrings, t, type StringKey } from '../lib/i18n'
import en from '../locales/en.json'
import hi from '../locales/hi.json'
import ta from '../locales/ta.json'

// ---------------------------------------------------------------------------
// Form data schema (PRD 10.1, 12; ADR-004: every form records its source and
// never claims a match it has not checked).
// ---------------------------------------------------------------------------

// Tamil is optional on the UP demo forms (falls back to English) and required on the letter.
const bilingual = z.object({ hi: z.string().min(1), en: z.string().min(1), ta: z.string().min(1).optional() })
const trilingual = bilingual.required({ ta: true })

const optionSchema = z.object({
  value: z.string().regex(/^[a-z0-9_]+$/),
  label: bilingual,
})

const fieldSchema = z
  .object({
    key: z.string().regex(/^[a-z][a-z0-9_]*$/),
    label: bilingual,
    type: z.enum(['text', 'digits', 'choice', 'date', 'longtext']),
    required: z.boolean(),
    length: z.number().int().positive().optional(),
    maxLength: z.number().int().positive().optional(),
    options: z.array(optionSchema).min(1).optional(),
  })
  // A digit field must state its size, so read-back can check it (FR-21).
  // PRD 12 fixes some lengths (mobile 10, Aadhaar 12); for amounts and meter
  // readings it gives none, so those declare an upper bound instead.
  .refine(
    (field) => field.type !== 'digits' || field.length !== undefined || field.maxLength !== undefined,
    { message: 'a digits field needs length or maxLength' },
  )
  .refine((field) => field.type !== 'longtext' || field.maxLength !== undefined, {
    message: 'a longtext field needs maxLength',
  })
  .refine((field) => field.type !== 'choice' || (field.options?.length ?? 0) > 0, {
    message: 'a choice field needs options',
  })
  .refine((field) => field.type === 'choice' || field.options === undefined, {
    message: 'only a choice field may carry options',
  })

const sectionSchema = z.object({
  title: bilingual,
  fields: z.array(fieldSchema).min(1),
})

const sourceSchema = z.object({
  url: z.string().min(1),
  retrievedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  version: z.string().min(1),
  verified: z.boolean(),
})

const guideStepSchema = z.object({ title: bilingual, detail: bilingual })

const common = {
  id: z.string().regex(/^[a-z0-9_]+$/),
  name: bilingual,
  useWhen: bilingual,
  submitTo: bilingual,
  documents: z.array(bilingual),
  source: sourceSchema,
  // Tamil text is a draft until a fluent reader has reviewed it.
  taReviewed: z.literal(false),
  filedOnline: z.boolean().optional(),
  portalUrl: z.string().optional(),
  onlineGuide: z.array(guideStepSchema).optional(),
}

const formSchema = z
  .object({ ...common, sections: z.array(sectionSchema).min(1) })
  // ADR-004: only portal forms carry a portal entry guide.
  .refine((form) => !form.onlineGuide || form.filedOnline === true, {
    message: 'onlineGuide is only allowed when filedOnline is true',
  })
  .refine((form) => !form.filedOnline || form.portalUrl !== undefined, {
    message: 'filedOnline forms need a portalUrl',
  })
  .refine((form) => !form.portalUrl || /^https?:\/\//.test(form.portalUrl), {
    message: 'portalUrl must be an http(s) URL',
  })

const blockSchema = z.object({
  key: z.string().regex(/^[a-z][a-z0-9_]*$/),
  label: trilingual,
  type: z.enum(['text', 'longtext']).optional(),
})

const letterSchema = z.object({
  ...common,
  name: trilingual,
  useWhen: trilingual,
  submitTo: trilingual,
  documents: z.array(trilingual),
  blocks: z.array(blockSchema).min(1),
})

const formFileSchema = z.union([formSchema, letterSchema])

type FormFile = z.infer<typeof formFileSchema>

const FORMS_DIR = path.join(process.cwd(), 'forms')

function readForms(): { file: string; data: FormFile }[] {
  return fs
    .readdirSync(FORMS_DIR)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((file) => ({
      file,
      data: formFileSchema.parse(JSON.parse(fs.readFileSync(path.join(FORMS_DIR, file), 'utf8'))),
    }))
}

// PRD 12.1-12.3 field lists, in order, with the declared type and requiredness.
const PRD_FIELDS: Record<
  string,
  { key: string; type: string; required: boolean; length?: number; maxLength?: number }[]
> = {
  jansunwai_complaint: [
    { key: 'applicant_name', type: 'text', required: true },
    { key: 'relation_name', type: 'text', required: true },
    { key: 'mobile', type: 'digits', required: true, length: 10 },
    { key: 'district', type: 'choice', required: true },
    { key: 'tehsil', type: 'text', required: false },
    { key: 'village', type: 'text', required: true },
    { key: 'pension_id', type: 'text', required: true },
    { key: 'subject', type: 'text', required: true },
    { key: 'description', type: 'longtext', required: true, maxLength: 1000 },
  ],
  ration_card_correction: [
    { key: 'ration_card_no', type: 'text', required: true },
    { key: 'head_of_family', type: 'text', required: true },
    { key: 'member_name', type: 'text', required: true },
    { key: 'field_to_correct', type: 'choice', required: true },
    { key: 'wrong_value', type: 'text', required: true },
    { key: 'correct_value', type: 'text', required: true },
    { key: 'aadhaar', type: 'digits', required: true, length: 12 },
    { key: 'reason', type: 'longtext', required: false, maxLength: 500 },
  ],
  electricity_bill_revision: [
    { key: 'account_no', type: 'digits', required: true, length: 10 },
    { key: 'consumer_name', type: 'text', required: true },
    { key: 'address', type: 'text', required: true },
    { key: 'bill_month', type: 'date', required: true },
    { key: 'billed_amount', type: 'digits', required: true },
    { key: 'meter_reading', type: 'digits', required: false },
    { key: 'reason', type: 'longtext', required: true, maxLength: 500 },
  ],
}

const LETTER_BLOCKS = [
  'addressee',
  'subject',
  'salutation',
  'paragraph_who',
  'paragraph_what',
  'paragraph_request',
  'closing',
]

describe('form files', () => {
  const forms = readForms()

  it('ships the three demo forms plus the fallback letter (PRD 12)', () => {
    expect(forms.map(({ file }) => file).sort()).toEqual([
      'electricity_bill_revision.json',
      'fallback_letter.json',
      'jansunwai_complaint.json',
      'ration_card_correction.json',
    ])
  })

  it('names every form after its file', () => {
    for (const { file, data } of forms) {
      expect(data.id).toBe(file.replace(/\.json$/, ''))
    }
  })

  it('records a source and never claims verification (ADR-004)', () => {
    for (const { data } of forms) {
      expect(data.source.url.length).toBeGreaterThan(0)
      expect(data.source.verified).toBe(false)
    }
  })

  it('only carries an online guide for forms filed online (ADR-004)', () => {
    for (const { data } of forms) {
      if ('onlineGuide' in data && data.onlineGuide) {
        expect(data.filedOnline).toBe(true)
        expect(data.portalUrl).toMatch(/^https:\/\//)
      }
      if (data.filedOnline) expect(data.portalUrl).toBeTruthy()
    }
  })

  describe('PRD 12 field lists', () => {
    for (const [id, expected] of Object.entries(PRD_FIELDS)) {
      it(`${id} has exactly the PRD fields, in order`, () => {
        const form = forms.find(({ data }) => data.id === id)?.data
        expect(form).toBeDefined()
        if (!form || !('sections' in form)) throw new Error(`${id} is not a form file`)

        const fields = form.sections.flatMap((section) => section.fields)
        expect(fields.map((field) => field.key)).toEqual(expected.map((field) => field.key))

        for (const want of expected) {
          const field = fields.find((candidate) => candidate.key === want.key)
          expect(field, `${id}.${want.key} missing`).toBeDefined()
          expect(field?.type, `${id}.${want.key} type`).toBe(want.type)
          expect(field?.required, `${id}.${want.key} required`).toBe(want.required)
          if (want.length !== undefined) expect(field?.length).toBe(want.length)
          if (want.maxLength !== undefined) expect(field?.maxLength).toBe(want.maxLength)
        }
      })
    }

    it('keeps field keys unique inside a form', () => {
      for (const { data } of forms) {
        if (!('sections' in data)) continue
        const keys = data.sections.flatMap((section) => section.fields.map((field) => field.key))
        expect(new Set(keys).size).toBe(keys.length)
      }
    })

    it('offers all 75 UP districts as the district choice', () => {
      const form = forms.find(({ data }) => data.id === 'jansunwai_complaint')?.data
      if (!form || !('sections' in form)) throw new Error('jansunwai form missing')
      const district = form.sections
        .flatMap((section) => section.fields)
        .find((field) => field.key === 'district')

      expect(district?.options).toHaveLength(75)
      const values = district?.options?.map((option) => option.value) ?? []
      expect(new Set(values).size).toBe(75)
      for (const option of district?.options ?? []) {
        expect(option.label.hi.length).toBeGreaterThan(0)
        expect(option.label.en.length).toBeGreaterThan(0)
      }
      expect(values).toContain('lucknow')
      expect(values).toContain('varanasi')
    })

    it('offers the four ration-card correction choices (PRD 12.2)', () => {
      const form = forms.find(({ data }) => data.id === 'ration_card_correction')?.data
      if (!form || !('sections' in form)) throw new Error('ration form missing')
      const choice = form.sections
        .flatMap((section) => section.fields)
        .find((field) => field.key === 'field_to_correct')

      expect(choice?.options?.map((option) => option.value)).toEqual([
        'name',
        'age',
        'relation',
        'address',
      ])
    })

    it('describes the Jansunwai portal in five generic steps, not invented fields', () => {
      const form = forms.find(({ data }) => data.id === 'jansunwai_complaint')?.data
      if (!form || !('sections' in form)) throw new Error('jansunwai form missing')

      expect(form.filedOnline).toBe(true)
      expect(form.portalUrl).toBe('https://jansunwai.up.nic.in')
      expect(form.onlineGuide).toHaveLength(5)
      for (const step of form.onlineGuide ?? []) {
        expect(step.title.hi.length).toBeGreaterThan(0)
        expect(step.detail.en.length).toBeGreaterThan(0)
      }
    })
  })

  describe('fallback letter (PRD 12.4)', () => {
    const letter = forms.find(({ data }) => data.id === 'fallback_letter')?.data

    it('is a letter config, not a form', () => {
      expect(letter).toBeDefined()
      expect(letter && 'blocks' in letter).toBe(true)
      expect(letter && 'sections' in letter).toBe(false)
    })

    it('lists the ordered blocks from the PRD', () => {
      if (!letter || !('blocks' in letter)) throw new Error('fallback letter missing')
      expect(letter.blocks.map((block) => block.key)).toEqual(LETTER_BLOCKS)
      for (const block of letter.blocks) {
        expect(block.label.hi.length).toBeGreaterThan(0)
        expect(block.label.en.length).toBeGreaterThan(0)
      }
    })

    it('carries Tamil for every block, in Tamil script', () => {
      if (!letter || !('blocks' in letter)) throw new Error('fallback letter missing')
      for (const text of [letter.name, letter.useWhen, letter.submitTo, ...letter.blocks.map((b) => b.label)]) {
        expect(text.ta, text.en).toMatch(/[\u0B80-\u0BFF]/)
      }
    })

    it('is honest that it is a custom template', () => {
      expect(letter?.source.url).toContain('custom template')
      expect(letter?.source.verified).toBe(false)
      expect(letter?.filedOnline).toBe(false)
    })
  })
})

// ---------------------------------------------------------------------------
// UI locales (FR-3, FR-6): three files, one key tree, matching placeholders.
// ---------------------------------------------------------------------------

const localeFiles = { hi, en, ta } as const

// The only keys allowed to carry placeholders, and the exact set each takes.
const PLACEHOLDERS: Record<string, string[]> = {
  'form.charCount': ['count', 'max'],
  'dashboard.filedOn': ['date'],
  'dashboard.ref': ['ref'],
  'dashboard.forPerson': ['name'],
  'dashboard.progress': ['done', 'total'],
  'complaint.progress': ['done', 'total'],
  'complaint.call': ['phone'],
  'complaint.evStatus': ['status'],
  'complaint.evFollowup': ['date'],
  'complaint.escalateStep': ['n'],
  'portal.stepOf': ['n', 'total'],
  'readback.filledOne': ['label', 'value'],
  'readback.askMissing': ['label'],
  'readback.corrected': ['label', 'value'],
  'readback.unsureNotice': ['label'],
  'readback.lengthError': ['label', 'got', 'want'],
  'readback.heardRepeat': ['text'],
  'readback.printConfirm': ['label'],
  'readback.printConfirmMany': ['count', 'labels'],
  'ask.missingMany': ['count'],
  'readback.secondProblem': ['topic'],
  'readback.contradiction': ['prev', 'now'],
  'readback.switchedForm': ['form'],
  'readback.valueReplaced': ['label'],
  'workspace.previousValue': ['value'],
  'workspace.editField': ['label'],
  'workspace.confirmField': ['label'],
  'workspace.suggestSay': ['reason', 'form'],
  'workspace.filledSay': ['list'],
  'workspace.changedSay': ['list'],
  'workspace.changedItem': ['label', 'value', 'previous'],
  'workspace.fromHeard': ['text'],
  'workspace.whyLength': ['got', 'want'],
  'workspace.suggestOption': ['form'],
  'checklist.progress': ['done', 'total'],
  'questions.progress': ['n', 'total'],
  'questions.digitCount': ['got', 'want'],
  'questions.fromStory': ['text'],
  'nextSteps.level': ['n'],
  'nextSteps.retrieved': ['date'],
  'landing.hero.proof': ['count'],
  'landing.faq.a8': ['count'],
  'landing.trust.status': ['verified', 'total'],
  'landing.coverage.count': ['count'],
}

function flatten(value: unknown, prefix = ''): Record<string, string> {
  if (typeof value === 'string') return { [prefix]: value }
  if (value === null || typeof value !== 'object') return {}
  return Object.entries(value as Record<string, unknown>).reduce<Record<string, string>>(
    (flat, [key, child]) => ({ ...flat, ...flatten(child, prefix ? `${prefix}.${key}` : key) }),
    {},
  )
}

const flat = {
  hi: flatten(localeFiles.hi),
  en: flatten(localeFiles.en),
  ta: flatten(localeFiles.ta),
}

function placeholdersOf(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()
}

describe('UI locales', () => {
  it('ships three languages, none right-to-left', () => {
    expect(Object.keys(flat)).toEqual(['hi', 'en', 'ta'])
    expect(UI_LANGS.map((lang) => lang.code)).toEqual(['hi', 'en', 'ta'])
    expect(UI_LANGS.filter((lang) => lang.dir === 'rtl')).toHaveLength(0)
  })

  it('has an identical key tree in every language', () => {
    const english = Object.keys(flat.en).sort()
    expect(english.length).toBeGreaterThan(100)
    for (const lang of ['hi', 'ta'] as const) {
      expect(Object.keys(flat[lang]).sort()).toEqual(english)
    }
  })

  it('has no empty strings', () => {
    for (const [lang, strings] of Object.entries(flat)) {
      for (const [key, value] of Object.entries(strings)) {
        expect(value.trim(), `${lang}.${key} is empty`).not.toBe('')
      }
    }
  })

  it('keeps the documented placeholders in every language', () => {
    for (const [key, expected] of Object.entries(PLACEHOLDERS)) {
      for (const [lang, strings] of Object.entries(flat)) {
        expect(strings[key], `${lang}.${key} missing`).toBeDefined()
        expect(placeholdersOf(strings[key]), `${lang}.${key}`).toEqual([...expected].sort())
      }
    }
  })

  it('puts no placeholders anywhere else', () => {
    for (const [lang, strings] of Object.entries(flat)) {
      for (const [key, value] of Object.entries(strings)) {
        if (PLACEHOLDERS[key]) continue
        expect(placeholdersOf(value), `${lang}.${key}`).toEqual([])
      }
    }
  })

  it('writes each language in its own script', () => {
    const scripts: Record<'hi' | 'ta', RegExp> = {
      hi: /[\u0900-\u097F]/,
      ta: /[\u0B80-\u0BFF]/,
    }
    for (const [lang, pattern] of Object.entries(scripts)) {
      const values = Object.values(flat[lang as 'hi' | 'ta'])
      const inScript = values.filter((value) => pattern.test(value)).length
      expect(inScript / values.length, `${lang} script coverage`).toBeGreaterThan(0.8)
    }
    // Hindi must not leak Arabic script.
    expect(Object.values(flat.hi).some((value) => /[\u0600-\u06FF]/.test(value))).toBe(false)
  })
})

describe('i18n helpers', () => {
  it('returns the strings for a language', () => {
    expect(getStrings('hi').app.name).toBe('मुंशी')
    expect(getStrings('en').app.name).toBe('Munshi')
    expect(getStrings('ta').app.name).toBe('முன்ஷி')
  })

  it('resolves a dotted key and fills placeholders', () => {
    expect(t(getStrings('en'), 'form.charCount', { count: 12, max: 1000 })).toBe(
      '12 of 1000 characters',
    )
    expect(t(getStrings('hi'), 'portal.stepOf', { n: 2, total: 5 })).toBe('चरण 5 में से 2')
    expect(t(getStrings('ta'), 'readback.corrected', { label: 'பெயர்', value: 'ராமு' })).toBe(
      'பெயர் ராமு என மாற்றப்பட்டது. இது சரியா?',
    )
  })

  it('leaves unknown placeholders untouched', () => {
    expect(t(getStrings('en'), 'readback.filledOne', { label: 'Name' })).toBe('Name: {value}')
  })

  it('returns the key when the path does not exist', () => {
    expect(t(getStrings('en'), 'nope.not.here' as StringKey)).toBe('nope.not.here')
  })
})
