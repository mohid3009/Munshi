// Tamil as a third form language: fallback rules, number handling and the
// FR-26 description check on Tamil text.
import { describe, expect, it } from 'vitest'
import {
  FORM_LANGS,
  canonicalChoice,
  fieldLabel,
  formFields,
  getForm,
  isFormLang,
  localised,
  type FormDef,
} from '../lib/ai/forms'
import { checkDescription, digitSequences, tamilNumberWords } from '../lib/ai/describe'
import { fillSystem } from '../lib/ai/prompts'
import { FillRequestSchema } from '../lib/ai/schemas'
import { check as lengthCheck } from '../lib/checks/lengths'
import { toDigits } from '../lib/checks/numbers'
import { letterText } from '../lib/app/workspaceLogic'

const letter = getForm('fallback_letter') as FormDef
const jansunwai = getForm('jansunwai_complaint') as FormDef
const ration = getForm('ration_card_correction') as FormDef
const field = (form: FormDef, key: string) => formFields(form).find((f) => f.key === key)!

describe('form language mapping', () => {
  it('knows exactly hi, en and ta', () => {
    expect(FORM_LANGS).toEqual(['hi', 'en', 'ta'])
    for (const lang of FORM_LANGS) expect(isFormLang(lang)).toBe(true)
    for (const other of ['ur', '', null, undefined, 'TA']) expect(isFormLang(other)).toBe(false)
  })

  it('gives each language its own letter text, never another language', () => {
    expect(localised(letter.name, 'hi')).toEqual({ text: 'सादा आवेदन पत्र', fellBack: false })
    expect(localised(letter.name, 'en')).toEqual({ text: 'Plain application letter', fellBack: false })
    expect(localised(letter.name, 'ta')).toEqual({ text: 'சாதாரண விண்ணப்பக் கடிதம்', fellBack: false })
    expect(fieldLabel(field(letter, 'salutation'), 'ta')).toBe('ஐயா / அம்மா')
  })

  it('accepts ta on /api/fill and nothing outside the three', () => {
    const base = { text: 'x', formId: 'fallback_letter', values: {} }
    expect(FillRequestSchema.safeParse({ ...base, formLang: 'ta' }).success).toBe(true)
    expect(FillRequestSchema.safeParse({ ...base, formLang: 'ur' }).success).toBe(false)
  })
})

describe('Tamil fallback on the UP demo forms', () => {
  it('falls back to English (not Hindi, never empty) where a form has no Tamil', () => {
    const district = field(jansunwai, 'district')
    const lucknow = district.options!.find((o) => o.value === 'lucknow')!
    expect(lucknow.label.ta).toBeUndefined()
    expect(localised(lucknow.label, 'ta')).toEqual({ text: lucknow.label.en, fellBack: true })
    // Hindi and English keep their own text.
    expect(localised(lucknow.label, 'hi')).toEqual({ text: lucknow.label.hi, fellBack: false })
  })

  it('every field label resolves to non-empty text in Tamil', () => {
    for (const form of [jansunwai, ration, getForm('electricity_bill_revision') as FormDef, letter]) {
      for (const f of formFields(form)) expect(fieldLabel(f, 'ta').trim(), `${form.id}.${f.key}`).not.toBe('')
    }
  })

  it('maps a Tamil option label to its canonical value', () => {
    expect(canonicalChoice(field(ration, 'field_to_correct'), 'வயது', 'ta')).toBe('age')
    expect(canonicalChoice(field(jansunwai, 'district'), 'Lucknow', 'ta')).toBe('lucknow')
  })
})

describe('Tamil letter text', () => {
  it('uses Tamil headings for the addressee and subject', () => {
    const text = letterText(letter, {
      addressee: { value: 'மாவட்ட ஆட்சியர், சென்னை', status: 'ok' },
      subject: { value: 'குடிநீர் வரவில்லை', status: 'ok' },
      salutation: { value: 'ஐயா', status: 'ok' },
    }, 'ta')
    expect(text).toBe('பெறுநர்,\nமாவட்ட ஆட்சியர், சென்னை\n\nபொருள்: குடிநீர் வரவில்லை\n\nஐயா,')
  })

  it('asks the model for formal Tamil in Tamil script', () => {
    const system = fillSystem(letter, 'ta')
    expect(system).toContain('Tamil (Tamil script)')
    expect(system).toContain('தெளிவான கோரிக்கை')
    expect(fillSystem(letter, 'en')).not.toContain('Tamil')
  })
})

describe('Tamil numbers (FR-18)', () => {
  it('reads Tamil digits', () => {
    expect(toDigits('௯௮௭௬௫௪௩௨௧௦')).toBe('9876543210')
    expect(toDigits('98765 ௪௩௨௧௦')).toBe('9876543210')
  })

  it('reads formal and spoken Tamil digit words', () => {
    expect(toDigits('ஒன்பது எட்டு ஏழு ஆறு ஐந்து நான்கு மூன்று இரண்டு ஒன்று பூஜ்ஜியம்')).toBe('9876543210')
    expect(toDigits('ஒம்பது எட்டு ஏழு ஆறு அஞ்சு நாலு மூணு ரெண்டு ஒண்ணு ஜீரோ')).toBe('9876543210')
    expect(toDigits('என் நம்பர் 98765 43210')).toBe('9876543210')
    expect(toDigits('பத்து')).toBe('10')
  })

  it('still enforces the mobile length on Tamil input', () => {
    const nine = toDigits('௯௮௭௬௫௪௩௨௧')!
    expect(lengthCheck(nine, { type: 'digits', length: 10 })).toEqual({ ok: false, got: 9, want: 10 })
  })
})

describe('Tamil description check (FR-26)', () => {
  const facts = [
    'விண்ணப்பதாரரின் பெயர்: செல்வி',
    'கைபேசி எண்: 9876543210',
    'பிரச்சினை: மூன்று மாதமாக குடிநீர் வரவில்லை, வார்டு 42',
  ]

  it('passes a formal description built only from the facts', () => {
    const description =
      'வார்டு 42-இல் மூன்று மாதங்களாக குடிநீர் வரவில்லை. ஒரு தீர்வு காண தங்களை பணிவுடன் கேட்டுக்கொள்கிறேன்.'
    expect(checkDescription(description, facts)).toEqual({ ok: true, badNumbers: [] })
  })

  it('flags an invented number in ASCII or Tamil digits', () => {
    expect(checkDescription('வார்டு 45-இல் குடிநீர் வரவில்லை.', facts)).toEqual({ ok: false, badNumbers: ['45'] })
    expect(checkDescription('௫ மாதங்களாக குடிநீர் வரவில்லை.', facts).badNumbers).toEqual(['5'])
    expect(digitSequences('வார்டு ௪௨')).toEqual(['42'])
  })

  it('flags an invented Tamil number word', () => {
    expect(checkDescription('ஐந்து மாதங்களாக குடிநீர் வரவில்லை.', facts)).toEqual({ ok: false, badNumbers: ['ஐந்து'] })
  })

  it('accepts a number word whose value the facts or the dictation hold', () => {
    expect(checkDescription('மூன்று மாதங்களாக', ['காலம்: 3 மாதம்']).ok).toBe(true)
    // The TN sample: "3 naala" was dictated; the letter says மூன்று நாட்களாக.
    expect(checkDescription('மூன்று நாட்களாக மின்சாரம் இல்லை.', [], 'current illa 3 naala').ok).toBe(true)
    expect(checkDescription('ஐந்து நாட்களாக மின்சாரம் இல்லை.', [], 'current illa 3 naala').badNumbers).toEqual(['ஐந்து'])
  })

  it('leaves the digit rule unchanged: digits must be in the filled facts', () => {
    expect(checkDescription('3 நாட்களாக மின்சாரம் இல்லை.', [], 'current illa 3 naala').badNumbers).toEqual(['3'])
  })

  it('does not count ஒரு ("a") as a number, and accepts ஆறு ("river") when the facts say it', () => {
    expect(tamilNumberWords('ஒரு மனு')).toEqual([])
    expect(checkDescription('ஆறு அருகே உள்ள வீடு', ['முகவரி: ஆறு அருகே']).ok).toBe(true)
    expect(checkDescription('ஆறு மாதங்களாக', facts).badNumbers).toEqual(['ஆறு'])
  })

  it('knows a Latin name with a Tamil case suffix, and flags an unknown one', () => {
    const named = ['பெயர்: Ramesh']
    expect(checkDescription('Ramesh-க்கு ஓய்வூதியம் வரவில்லை.', named).ok).toBe(true)
    expect(checkDescription('Suresh-க்கு ஓய்வூதியம் வரவில்லை.', named).ok).toBe(false)
  })
})
