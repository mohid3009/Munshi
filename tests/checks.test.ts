import { describe, expect, it } from 'vitest'
import { toDigits, lengthOk } from '../lib/checks/numbers'
import { normaliseText, heardInInput } from '../lib/checks/heard'
import { mergeValue, type FieldValue } from '../lib/checks/merge'
import { expectedLength, check } from '../lib/checks/lengths'
import {
  SuggestRequestSchema,
  SuggestResponseSchema,
  FillRequestSchema,
  FillResponseSchema,
} from '../lib/ai/schemas'

// ---------------------------------------------------------------------------
// numbers.ts — PRD FR-18, ADR-008 "number words to digits"
// ---------------------------------------------------------------------------

describe('toDigits', () => {
  it('passes ASCII digits through', () => {
    expect(toDigits('9876543210')).toBe('9876543210')
  })

  it('strips spaces between digits', () => {
    expect(toDigits('9 8 7 6 5 4 3 2 1 0')).toBe('9876543210')
  })

  it('strips commas between digits', () => {
    expect(toDigits('9,8,7')).toBe('987')
  })

  it('strips newlines between digits', () => {
    expect(toDigits('98\n76')).toBe('9876')
  })

  it('strips mixed separators between digits', () => {
    expect(toDigits('12, 34 56')).toBe('123456')
  })

  it('converts Devanagari digits', () => {
    expect(toDigits('९८७६५४३२१०')).toBe('9876543210')
  })

  it('mixes Devanagari and ASCII digits', () => {
    expect(toDigits('९ 8 ७')).toBe('987')
  })

  it('converts Arabic-Indic and Urdu digits', () => {
    expect(toDigits('٤')).toBe('4')
    expect(toDigits('۴')).toBe('4')
  })

  it('joins digit-word sequences into an ID (journey step 5)', () => {
    expect(toDigits('nau aath saat chhe paanch chaar teen do ek shunya')).toBe('9876543210')
  })

  it('maps each Roman digit word', () => {
    expect(toDigits('shunya')).toBe('0')
    expect(toDigits('zer')).toBe('0')
    expect(toDigits('sifar')).toBe('0')
    expect(toDigits('ek')).toBe('1')
    expect(toDigits('do')).toBe('2')
    expect(toDigits('teen')).toBe('3')
    expect(toDigits('chaar')).toBe('4')
    expect(toDigits('char')).toBe('4')
    expect(toDigits('paanch')).toBe('5')
    expect(toDigits('panch')).toBe('5')
    expect(toDigits('chhe')).toBe('6')
    expect(toDigits('che')).toBe('6')
    expect(toDigits('saat')).toBe('7')
    expect(toDigits('aath')).toBe('8')
    expect(toDigits('nau')).toBe('9')
  })

  it('is case-insensitive', () => {
    expect(toDigits('NAU AATH')).toBe('98')
  })

  it('mixes digit words with plain digits', () => {
    expect(toDigits('nau 8 saat')).toBe('987')
  })

  it('maps standalone multi-digit words (das … sau)', () => {
    expect(toDigits('das')).toBe('10')
    expect(toDigits('dus')).toBe('10')
    expect(toDigits('giyarah')).toBe('11')
    expect(toDigits('gyarah')).toBe('11')
    expect(toDigits('barah')).toBe('12')
    expect(toDigits('terah')).toBe('13')
    expect(toDigits('chaudah')).toBe('14')
    expect(toDigits('pandrah')).toBe('15')
    expect(toDigits('solah')).toBe('16')
    expect(toDigits('satrah')).toBe('17')
    expect(toDigits('atharah')).toBe('18')
    expect(toDigits('unnees')).toBe('19')
    expect(toDigits('bees')).toBe('20')
    expect(toDigits('pachas')).toBe('50')
    expect(toDigits('sau')).toBe('100')
  })

  it('renders a multi-digit word among other words', () => {
    expect(toDigits('bees mahine')).toBe('20')
  })

  it('renders a multi-digit word next to digit words as its number (caller length-checks)', () => {
    // Not distinguishable from an ID attempt; the length check decides.
    expect(toDigits('nau bees ek')).toBe('9201')
  })

  it('unknown words break the run and return what completed', () => {
    expect(toDigits('nau aath kya saat')).toBe('98')
  })

  it('skips unknown words before the run starts', () => {
    expect(toDigits('naam Ram Dei, mobile nau aath')).toBe('98')
  })

  it('returns the first completed run when several numbers appear', () => {
    expect(toDigits('aadhaar 1234, mobile 9876543210')).toBe('1234')
  })

  it('extracts a single month count from a sentence (ER-3)', () => {
    expect(toDigits('paanch mahine')).toBe('5')
  })

  it('returns null when there is no digit material', () => {
    expect(toDigits('pension band hai')).toBeNull()
    expect(toDigits('')).toBeNull()
    expect(toDigits('   ')).toBeNull()
  })

  it('maps Devanagari number words (FR-18: Hindi words)', () => {
    expect(toDigits('नौ आठ सात')).toBe('987')
    expect(toDigits('पंद्रह')).toBe('15')
    expect(toDigits('शून्य')).toBe('0')
  })

  it('maps Urdu number words (FR-18: Urdu words)', () => {
    expect(toDigits('نو آٹھ سات')).toBe('987')
    expect(toDigits('پچاس')).toBe('50')
  })
})

describe('lengthOk', () => {
  it('accepts the exact length', () => {
    expect(lengthOk('9876543210', 10)).toBe(true)
  })

  it('rejects a short value', () => {
    expect(lengthOk('987654321', 10)).toBe(false)
  })

  it('rejects a long value', () => {
    expect(lengthOk('98765432101', 10)).toBe(false)
  })

  it('rejects non-digit characters', () => {
    expect(lengthOk('98765abc21', 10)).toBe(false)
  })

  it('rejects an empty value', () => {
    expect(lengthOk('', 0)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// heard.ts — PRD FR-17, ADR-008 "the heard-in-input check"
// ---------------------------------------------------------------------------

describe('normaliseText', () => {
  it('lowercases and trims', () => {
    expect(normaliseText('  Ram Dei  ')).toBe('ram dei')
  })

  it('collapses whitespace including tabs and newlines', () => {
    expect(normaliseText('a\tb\nc   d')).toBe('a b c d')
  })

  it('unifies non-breaking spaces', () => {
    expect(normaliseText('राम\u00A0देई')).toBe('राम देई')
  })

  it('unifies typographic single quotes', () => {
    expect(normaliseText('\u2018x\u2019')).toBe("'x'")
  })

  it('unifies typographic double quotes', () => {
    expect(normaliseText('\u201Cजय\u201D')).toBe('"जय"')
  })

  it('unifies dashes', () => {
    expect(normaliseText('a\u2013b\u2014c')).toBe('a-b-c')
  })

  it('strips zero-width characters', () => {
    expect(normaliseText('रा\u200Bम\u200Cदेई')).toBe('रामदेई')
  })

  it('composes Devanagari via NFKC', () => {
    // U+0958 (क़) is a composition exclusion: NFKC decomposes both spellings
    // to the same normal form, so they compare equal.
    expect(normaliseText('क\u093C')).toBe(normaliseText('\u0958'))
  })

  it('leaves plain Devanagari untouched', () => {
    expect(normaliseText('राम देई')).toBe('राम देई')
  })
})

describe('heardInInput', () => {
  it('finds a Roman heard phrase case-insensitively', () => {
    expect(heardInInput('Ram Dei', 'naam Ram Dei hai, Devi nahi')).toBe(true)
  })

  it('finds a Devanagari heard phrase', () => {
    expect(heardInInput('राम देई', 'नाम राम देई है')).toBe(true)
  })

  it('matches across case and extra whitespace', () => {
    expect(heardInInput('ram   dei', 'RAM DEI hai')).toBe(true)
  })

  it('matches typographic quotes against plain ones', () => {
    expect(heardInInput("ram 'dei'", 'ram \u2018dei\u2019')).toBe(true)
  })

  it('matches across different zero-width marks', () => {
    expect(heardInInput('रामदेई', 'रा\u200Cमदेई')).toBe(true)
  })

  it('matches composed vs decomposed Devanagari', () => {
    expect(heardInInput('\u0958', 'क\u093C')).toBe(true)
  })

  it('rejects a heard phrase that is not in the input', () => {
    expect(heardInInput('श्याम लाल', 'नाम राम देई है')).toBe(false)
  })

  it('rejects an empty heard phrase (invented-fact guard)', () => {
    expect(heardInInput('', 'anything')).toBe(false)
    expect(heardInInput('   ', 'anything')).toBe(false)
  })

  it('rejects a heard phrase longer than the input', () => {
    expect(heardInInput('naam ram dei hai ji', 'ram dei')).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// merge.ts — PRD FR-19, ER-4, 9.6 step 4
// ---------------------------------------------------------------------------

describe('mergeValue', () => {
  it('accepts a first value with its status and no previous', () => {
    expect(mergeValue(undefined, { value: 'सराय', status: 'ok', heard: 'sarai' })).toEqual({
      value: 'सराय',
      status: 'ok',
      heard: 'sarai',
    })
  })

  it('accepts a first unsure value', () => {
    expect(mergeValue(undefined, { value: 'सराय', status: 'unsure' })).toEqual({
      value: 'सराय',
      status: 'unsure',
    })
  })

  it('treats a first empty value as missing', () => {
    expect(mergeValue(undefined, { value: '', status: 'missing' })).toEqual({
      value: '',
      status: 'missing',
    })
  })

  it('silently overwrites a missing value with no previous', () => {
    const prev: FieldValue = { value: '', status: 'missing' }
    expect(mergeValue(prev, { value: 'सराय', status: 'ok', heard: 'sarai' })).toEqual({
      value: 'सराय',
      status: 'ok',
      heard: 'sarai',
    })
  })

  it('replacing an ok value marks it unsure and keeps previous (FR-19, PRD 9.5 example)', () => {
    const prev: FieldValue = { value: 'राम देवी', status: 'ok' }
    expect(
      mergeValue(prev, { value: 'राम देई', status: 'unsure', heard: 'Ram Dei' }),
    ).toEqual({
      value: 'राम देई',
      status: 'unsure',
      heard: 'Ram Dei',
      previous: 'राम देवी',
    })
  })

  it('replacing an ok value marks unsure even when the next claims ok', () => {
    const prev: FieldValue = { value: '9876543210', status: 'ok' }
    expect(mergeValue(prev, { value: '9876543211', status: 'ok' }).status).toBe('unsure')
  })

  it('re-asserting the same ok value keeps it ok (no unsure loop)', () => {
    const prev: FieldValue = { value: 'राम देई', status: 'ok', heard: 'Ram Dei' }
    expect(mergeValue(prev, { value: 'राम देई', status: 'unsure', heard: 'Ram Dei' })).toEqual(prev)
  })

  it('replacing an unsure value keeps the unsure value as previous (ER-4)', () => {
    const prev: FieldValue = { value: 'सरैया', status: 'unsure' }
    expect(mergeValue(prev, { value: 'सराय', status: 'ok' })).toEqual({
      value: 'सराय',
      status: 'ok',
      previous: 'सरैया',
    })
  })

  it('an empty next value keeps the previous value untouched', () => {
    const prev: FieldValue = { value: 'राम देई', status: 'ok', heard: 'Ram Dei' }
    expect(mergeValue(prev, { value: '   ', status: 'unsure' })).toEqual(prev)
  })

  it('a non-empty value claiming missing status is coerced to unsure', () => {
    expect(mergeValue(undefined, { value: 'x', status: 'missing' })).toEqual({
      value: 'x',
      status: 'unsure',
    })
  })

  it('carries the newest heard', () => {
    const prev: FieldValue = { value: 'राम देवी', status: 'ok', heard: 'Ram Devi' }
    expect(mergeValue(prev, { value: 'राम देई', status: 'unsure', heard: 'Ram Dei' }).heard).toBe(
      'Ram Dei',
    )
  })
})

// ---------------------------------------------------------------------------
// lengths.ts — PRD FR-18, ER-5
// ---------------------------------------------------------------------------

describe('expectedLength', () => {
  it('returns the exact length for digits fields', () => {
    expect(expectedLength('digits', { type: 'digits', length: 10 })).toBe(10)
    expect(expectedLength('digits', { type: 'digits', length: 12 })).toBe(12)
  })

  it('returns null for digits fields without a fixed length', () => {
    expect(expectedLength('digits', { type: 'digits' })).toBeNull()
  })

  it('returns null for non-digits fields even with a length property', () => {
    expect(expectedLength('text', { type: 'text' })).toBeNull()
    expect(expectedLength('longtext', { type: 'longtext', length: 1000 })).toBeNull()
  })
})

describe('check (ER-5 got/want counts)', () => {
  it('accepts a value of the exact length', () => {
    expect(check('9876543210', { type: 'digits', length: 10 })).toEqual({
      ok: true,
      got: 10,
      want: 10,
    })
  })

  it('reports 9 digits when 10 are wanted', () => {
    expect(check('987654321', { type: 'digits', length: 10 })).toEqual({
      ok: false,
      got: 9,
      want: 10,
    })
  })

  it('reports 11 digits when 10 are wanted', () => {
    expect(check('98765432101', { type: 'digits', length: 10 })).toEqual({
      ok: false,
      got: 11,
      want: 10,
    })
  })

  it('rejects an empty digits value', () => {
    expect(check('', { type: 'digits', length: 10 }).ok).toBe(false)
  })

  it('rejects non-digit characters in a digits field', () => {
    expect(check('98765abc21', { type: 'digits', length: 10 }).ok).toBe(false)
  })

  it('accepts any length when the digits field has no fixed length', () => {
    expect(check('12345', { type: 'digits' })).toEqual({ ok: true, got: 5, want: null })
  })

  it('rejects non-digits in a digits field without a fixed length', () => {
    expect(check('abc', { type: 'digits' }).ok).toBe(false)
  })

  it('always accepts text fields', () => {
    expect(check('राम देई', { type: 'text' })).toEqual({ ok: true, got: 7, want: null })
  })
})

// ---------------------------------------------------------------------------
// ai/schemas.ts — PRD 9.5 API contracts, ER-12
// ---------------------------------------------------------------------------

describe('SuggestResponseSchema', () => {
  it('accepts the PRD 9.5 example', () => {
    const result = SuggestResponseSchema.safeParse({
      requestId: 'r_1042',
      suggestions: [
        { formId: 'jansunwai_complaint', reason: 'पेंशन रुकने की शिकायत', confidence: 0.86 },
        { formId: 'ration_card_correction', reason: '...', confidence: 0.07 },
        { formId: 'electricity_bill_revision', reason: '...', confidence: 0.03 },
      ],
      understood: 'राम देई की पेंशन पाँच महीने से बंद',
    })
    expect(result.success).toBe(true)
  })

  it('rejects a confidence above 1', () => {
    const result = SuggestResponseSchema.safeParse({
      requestId: 'r_1',
      suggestions: [{ formId: 'f', reason: 'r', confidence: 1.2 }],
      understood: 'x',
    })
    expect(result.success).toBe(false)
  })

  it('rejects a confidence below 0', () => {
    const result = SuggestResponseSchema.safeParse({
      requestId: 'r_1',
      suggestions: [{ formId: 'f', reason: 'r', confidence: -0.1 }],
      understood: 'x',
    })
    expect(result.success).toBe(false)
  })

  it('accepts an empty suggestions array (FR-13: ask to repeat, never guess)', () => {
    const result = SuggestResponseSchema.safeParse({
      requestId: 'r_1',
      suggestions: [],
      understood: 'x',
    })
    expect(result.success).toBe(true)
  })

  it('rejects more than three suggestions', () => {
    const result = SuggestResponseSchema.safeParse({
      requestId: 'r_1',
      suggestions: [
        { formId: 'a', reason: 'r', confidence: 0.1 },
        { formId: 'b', reason: 'r', confidence: 0.1 },
        { formId: 'c', reason: 'r', confidence: 0.1 },
        { formId: 'd', reason: 'r', confidence: 0.1 },
      ],
      understood: 'x',
    })
    expect(result.success).toBe(false)
  })

  it('rejects an empty requestId or understood', () => {
    const base = { requestId: 'r_1', suggestions: [{ formId: 'f', reason: 'r', confidence: 0.5 }] }
    expect(SuggestResponseSchema.safeParse({ ...base, understood: '' }).success).toBe(false)
    expect(
      SuggestResponseSchema.safeParse({
        ...base,
        requestId: '',
        understood: 'x',
      }).success,
    ).toBe(false)
  })
})

describe('FillResponseSchema', () => {
  it('accepts the PRD 9.5 example', () => {
    const result = FillResponseSchema.safeParse({
      requestId: 'r_1043',
      values: {
        applicant_name: {
          value: 'राम देई',
          status: 'unsure',
          heard: 'Ram Dei',
          previous: 'राम देवी',
        },
      },
      nextAsk: 'applicant_name',
      say: 'नाम राम देई किया। सही है?',
    })
    expect(result.success).toBe(true)
  })

  it('accepts nextAsk null', () => {
    const result = FillResponseSchema.safeParse({
      requestId: 'r_1',
      values: {},
      nextAsk: null,
      say: 'फ़ॉर्म तैयार है।',
    })
    expect(result.success).toBe(true)
  })

  it('rejects an unknown status', () => {
    const result = FillResponseSchema.safeParse({
      requestId: 'r_1',
      values: { name: { value: 'x', status: 'invented' } },
      nextAsk: null,
      say: 's',
    })
    expect(result.success).toBe(false)
  })

  it('rejects an ok status with an empty value (ER-12: retry)', () => {
    const result = FillResponseSchema.safeParse({
      requestId: 'r_1',
      values: { name: { value: '', status: 'ok' } },
      nextAsk: null,
      say: 's',
    })
    expect(result.success).toBe(false)
  })

  it('rejects a missing status with a non-empty value', () => {
    const result = FillResponseSchema.safeParse({
      requestId: 'r_1',
      values: { name: { value: 'guess', status: 'missing' } },
      nextAsk: null,
      say: 's',
    })
    expect(result.success).toBe(false)
  })

  it('rejects a missing say', () => {
    const result = FillResponseSchema.safeParse({
      requestId: 'r_1',
      values: {},
      nextAsk: null,
    })
    expect(result.success).toBe(false)
  })
})

describe('request schemas', () => {
  it('accepts the PRD 9.5 suggest request', () => {
    expect(
      SuggestRequestSchema.safeParse({ text: 'Pension chaar mahine se band hai', uiLang: 'hi' })
        .success,
    ).toBe(true)
  })

  it('caps text at 4000 characters', () => {
    expect(SuggestRequestSchema.safeParse({ text: 'a'.repeat(4000), uiLang: 'hi' }).success).toBe(
      true,
    )
    expect(SuggestRequestSchema.safeParse({ text: 'a'.repeat(4001), uiLang: 'hi' }).success).toBe(
      false,
    )
  })

  it('rejects an empty text or unknown uiLang', () => {
    expect(SuggestRequestSchema.safeParse({ text: '', uiLang: 'hi' }).success).toBe(false)
    expect(SuggestRequestSchema.safeParse({ text: 'x', uiLang: 'fr' }).success).toBe(false)
  })

  it('accepts the PRD 9.5 fill request', () => {
    expect(
      FillRequestSchema.safeParse({
        text: 'naam Ram Dei hai, Devi nahi',
        formId: 'jansunwai_complaint',
        values: {
          applicant_name: { value: 'राम देवी', status: 'ok', heard: 'Ram Devi' },
        },
      }).success,
    ).toBe(true)
  })

  it('allows a missing field value in a fill request', () => {
    expect(
      FillRequestSchema.safeParse({
        text: 'x',
        formId: 'f',
        values: { mobile: { value: '', status: 'missing' } },
      }).success,
    ).toBe(true)
  })
})
