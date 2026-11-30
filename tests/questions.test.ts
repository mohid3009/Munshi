// Guided questions (ADR-019): which fields are asked, suggestions, answer checks and events.
import { describe, expect, it } from 'vitest'
import { getForm } from '../lib/ai/forms'
import { getRoute } from '../lib/complaints'
import {
  answerEvents,
  checkAnswer,
  digitCount,
  firstOpen,
  holdForConfirm,
  initialAnswer,
  openCount,
  profileSuggestions,
  questionFields,
} from '../lib/app/questions'
import { initialState, reducer, type AppState, type StateEvent } from '../lib/state/reducer'

const letter = getForm('fallback_letter')!
const jansunwai = getForm('jansunwai_complaint')!
const electricity = getForm('electricity_bill_revision')!
const route = getRoute('tn_electricity_minnagam')!
const keys = (form = jansunwai) => questionFields(form).map((f) => f.key)

describe('questionFields', () => {
  it('asks required short fields first in form order, then optional ones; never the description', () => {
    expect(keys()).toEqual(['applicant_name', 'relation_name', 'mobile', 'district', 'village', 'pension_id', 'subject', 'tehsil'])
    expect(keys(electricity)).not.toContain('reason')
  })
  it('asks the letter header and closing, not its paragraphs', () => {
    expect(keys(letter)).toEqual(['addressee', 'subject', 'salutation', 'closing'])
  })
})

describe('firstOpen / openCount', () => {
  const fields = questionFields(jansunwai)
  it('opens at the first field not confirmed', () => {
    expect(firstOpen(fields, {})).toBe(0)
    expect(firstOpen(fields, { applicant_name: { value: 'a', status: 'ok' }, relation_name: { value: 'b', status: 'unsure' } })).toBe(1)
    expect(openCount(fields, { applicant_name: { value: 'a', status: 'ok' } })).toBe(fields.length - 1)
  })
  it('opens at the last question when every one is confirmed', () => {
    const all = Object.fromEntries(fields.map((f) => [f.key, { value: 'x', status: 'ok' as const }]))
    expect(firstOpen(fields, all)).toBe(fields.length - 1)
    expect(openCount(fields, all)).toBe(0)
  })
})

describe('checkAnswer', () => {
  const mobile = jansunwai.sections!.flatMap((x) => x.fields).find((f) => f.key === 'mobile')!
  const district = jansunwai.sections!.flatMap((x) => x.fields).find((f) => f.key === 'district')!
  const name = jansunwai.sections!.flatMap((x) => x.fields).find((f) => f.key === 'applicant_name')!
  it('blocks a 9-digit mobile and passes 10 (the length rule, not re-implemented)', () => {
    expect(checkAnswer(mobile, '987654321', 'en')).toEqual({ ok: false, error: 'length', got: 9, want: 10 })
    expect(checkAnswer(mobile, '98765 43210', 'en')).toEqual({ ok: true, value: '9876543210' })
    expect(digitCount('98765 4321')).toBe(9)
  })
  it('needs a known option for a choice and a value for text', () => {
    expect(checkAnswer(district, 'Lucknow', 'en')).toEqual({ ok: true, value: 'lucknow' })
    expect(checkAnswer(district, 'Chennai', 'en')).toEqual({ ok: false, error: 'choice' })
    expect(checkAnswer(district, '', 'en')).toEqual({ ok: false, error: 'choice' })
    expect(checkAnswer(name, '  ', 'en')).toEqual({ ok: false, error: 'empty' })
    expect(checkAnswer(name, ' Ram Dei ', 'en')).toEqual({ ok: true, value: 'Ram Dei' })
  })
})

describe('profileSuggestions', () => {
  const profile = { name: 'Kavitha', mobile: '98765 43210', district: 'Lucknow', address: 'Ponneri' }
  it('maps the citizen profile onto matching fields; nothing from the story', () => {
    expect(profileSuggestions({ form: jansunwai, formLang: 'en', mode: 'citizen', profile })).toEqual({
      applicant_name: { value: 'Kavitha', source: 'profile' },
      mobile: { value: '9876543210', source: 'profile' },
      district: { value: 'lucknow', source: 'profile' },
    })
  })
  it('drops a district that is not one of the options', () => {
    expect(profileSuggestions({ form: jansunwai, formLang: 'en', mode: 'citizen', profile: { district: 'Chennai' } })).toEqual({})
  })
  it('writer mode suggests only the applicant name, from onBehalfOf', () => {
    expect(profileSuggestions({ form: jansunwai, formLang: 'en', mode: 'writer', profile, onBehalfOf: 'Selvi' })).toEqual({
      applicant_name: { value: 'Selvi', source: 'profile' },
    })
  })
  it('the letter takes the addressee from the route and the closing from the profile', () => {
    const s = profileSuggestions({ form: letter, route, formLang: 'en', mode: 'citizen', profile })
    expect(s.addressee).toEqual({ value: route.authority.name.en, source: 'route' })
    expect(s.closing?.source).toBe('profile')
    expect(s.closing?.value).toContain('Kavitha')
  })
})

describe('initialAnswer / holdForConfirm', () => {
  const date = electricity.sections!.flatMap((x) => x.fields).find((f) => f.key === 'bill_month')!
  const name = jansunwai.sections![0].fields[0]
  it('prefers the stored value, then the suggestion', () => {
    expect(initialAnswer(name, { value: 'A', status: 'unsure' }, { value: 'B', source: 'profile' })).toBe('A')
    expect(initialAnswer(name, undefined, { value: 'B', source: 'profile' })).toBe('B')
    expect(initialAnswer(name, undefined, undefined)).toBe('')
  })
  it('a date input only takes YYYY-MM-DD', () => {
    expect(initialAnswer(date, { value: 'March 2026', status: 'unsure' }, undefined)).toBe('')
    expect(initialAnswer(date, { value: '2026-03-01', status: 'unsure' }, undefined)).toBe('2026-03-01')
  })
  it('story values that will be asked are held as unsure; others are untouched; nothing is upgraded', () => {
    const held = holdForConfirm(
      { subject: { value: 's', status: 'ok', heard: 'h' }, paragraph_what: { value: 'p', status: 'ok' }, closing: { value: 'c', status: 'unsure' } },
      ['subject', 'closing'],
    )
    expect(held.subject).toEqual({ value: 's', status: 'unsure', heard: 'h' })
    expect(held.paragraph_what.status).toBe('ok')
    expect(held.closing.status).toBe('unsure')
  })
})

describe('answerEvents through the reducer', () => {
  const at = '2026-11-30T09:00:00Z'
  const run = (s: AppState, ...events: StateEvent[]) => events.reduce(reducer, s)
  const dashboard = run(initialState(), { type: 'SET_LANG', uiLang: 'en' }, { type: 'SET_MODE', mode: 'citizen' })
  const questions = run(
    dashboard,
    { type: 'NEW_COMPLAINT', sessionId: 'q1', createdAt: at },
    { type: 'SUBMIT_STORY', story: 's' },
    { type: 'SUGGESTIONS_OK', suggestions: [], routes: [{ routeId: 'tn_electricity_minnagam', reason: 'r', confidence: 0.9 }] },
    { type: 'ACCEPT_ROUTE', routeId: 'tn_electricity_minnagam' },
    { type: 'CHECKLIST_CONTINUE' },
  )
  const subject = letter.blocks!.find((f) => f.key === 'subject')!
  it('a new answer is stored and becomes ok by the confirm', () => {
    const next = run(questions, ...answerEvents(subject, undefined, 'No power'))
    expect(next.session?.values.subject).toEqual({ value: 'No power', status: 'ok' })
  })
  it('confirming an unchanged story value only sends CONFIRM and keeps its evidence', () => {
    const withStory = run(questions, { type: 'FILL_OK', values: { subject: { value: 'Power cut', status: 'unsure', heard: 'current illa' } } })
    const ev = answerEvents(subject, withStory.session!.values.subject, 'Power cut')
    expect(ev).toEqual([{ type: 'CONFIRM', fieldKey: 'subject' }])
    expect(run(withStory, ...ev).session?.values.subject).toEqual({ value: 'Power cut', status: 'ok', heard: 'current illa' })
  })
  it('changing a confirmed answer keeps the previous value (merge rule)', () => {
    const first = run(questions, ...answerEvents(subject, undefined, 'A'))
    const second = run(first, ...answerEvents(subject, first.session!.values.subject, 'B'))
    expect(second.session?.values.subject).toMatchObject({ value: 'B', status: 'ok', previous: 'A' })
  })
})
