import { describe, expect, it } from 'vitest'
import { FORMS, formFields, getForm } from '../lib/ai/forms'
import { chunkDigits, fieldText, isUnconfirmed, missingRequired, selectedOption } from '../lib/print/helpers'

describe('print helpers', () => {
  it('chunks digits into fixed boxes, padding and stripping', () => {
    expect(chunkDigits('1234 5678', 12)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '', '', '', ''])
    expect(chunkDigits('12345', 3)).toEqual(['1', '2', '3'])
    expect(chunkDigits('987')).toEqual(['9', '8', '7'])
  })

  it('lists required fields that are empty', () => {
    const form = getForm('ration_card_correction')!
    const fields = formFields(form)
    const values = { ration_card_no: { value: 'UP123', status: 'ok' as const } }
    const missing = missingRequired(form, fields, values, null).map((f) => f.key)
    expect(missing).toContain('aadhaar')
    expect(missing).not.toContain('ration_card_no')
    expect(missing).not.toContain('reason')
  })

  it('falls back to the description for longtext in sectioned forms only', () => {
    const jan = getForm('jansunwai_complaint')!
    const f = formFields(jan).find((x) => x.key === 'description')!
    expect(fieldText(jan, f, {}, ' desc ')).toBe('desc')
    const letter = getForm('fallback_letter')!
    const b = formFields(letter).find((x) => x.type === 'longtext')!
    expect(fieldText(letter, b, {}, 'desc')).toBe('')
    expect(FORMS.length).toBeGreaterThan(0)
  })

  it('flags unconfirmed values and resolves choices', () => {
    expect(isUnconfirmed({ value: 'x', status: 'unsure' })).toBe(true)
    expect(isUnconfirmed({ value: 'x', status: 'ok' })).toBe(false)
    expect(isUnconfirmed({ value: '', status: 'missing' })).toBe(false)
    const form = getForm('ration_card_correction')!
    const f = formFields(form).find((x) => x.key === 'field_to_correct')!
    expect(selectedOption(f, { field_to_correct: { value: 'age', status: 'ok' } })).toBe('age')
    expect(selectedOption(f, { field_to_correct: { value: 'zzz', status: 'ok' } })).toBe('')
  })
})
