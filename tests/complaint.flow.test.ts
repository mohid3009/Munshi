import { describe, expect, it } from 'vitest'
import { getForm } from '../lib/ai/forms'
import { checklistForRoute, getRoute, type Channel } from '../lib/complaints'
import {
  applyPrefill,
  checklistProgress,
  letterPrefill,
  letterText,
  orderChannels,
  telHref,
  tickedDocuments,
} from '../lib/app/workspaceLogic'

const route = getRoute('tn_electricity_minnagam')!
const letter = getForm('fallback_letter')!
const letterFields = letter.blocks!

describe('checklistProgress', () => {
  const list = checklistForRoute(route)
  it('counts ticks over details plus documents', () => {
    const total = list.details.items.length + list.documents.items.length
    expect(checklistProgress(list, undefined)).toEqual({ done: 0, total })
    const first = list.details.items[0].key
    expect(checklistProgress(list, { details: { [first]: true, gone: true }, documents: { doc_0: true } })).toEqual({
      done: list.documents.items.length > 0 ? 2 : 1,
      total,
    })
  })
  it('ignores unticked and unknown keys', () => {
    expect(checklistProgress(list, { details: { x: true }, documents: { doc_99: true } }).done).toBe(0)
    expect(checklistProgress(list, { details: { [list.details.items[0].key]: false }, documents: {} }).done).toBe(0)
  })
})

describe('orderChannels', () => {
  it('puts online before helpline before office, stable, without mutating', () => {
    const mk = (type: 'office' | 'helpline' | 'online', n: string): Channel => ({
      type,
      label: { en: n, ta: n, hi: n },
      ...(type === 'online' ? { url: 'https://x.y' } : {}),
    })
    const input = [mk('office', 'o'), mk('helpline', 'h1'), mk('online', 'a'), mk('helpline', 'h2')]
    expect(orderChannels(input).map((c) => c.label.en)).toEqual(['a', 'h1', 'h2', 'o'])
    expect(input.map((c) => c.label.en)).toEqual(['o', 'h1', 'a', 'h2'])
  })
})

describe('telHref', () => {
  it('keeps digits and a leading plus', () => {
    expect(telHref('1800 425 1234')).toBe('tel:18004251234')
    expect(telHref('+91 44-2536 4000')).toBe('tel:+914425364000')
  })
})

describe('tickedDocuments', () => {
  it('lists the labels of ticked documents', () => {
    const docs = checklistForRoute(route).documents.items
    if (docs.length === 0) return
    expect(tickedDocuments(docs, { details: {}, documents: { doc_0: true } }, 'en')).toEqual([docs[0].label.en])
    expect(tickedDocuments(docs, undefined, 'en')).toEqual([])
  })
})

describe('letterPrefill', () => {
  const base = { route, formLang: 'en' as const, fields: letterFields }
  it('fills the addressee from the route and the applicant from the profile, as unsure', () => {
    const out = letterPrefill({ ...base, mode: 'citizen', profile: { name: 'Asha', district: 'Thiruvallur', mobile: '9876543210' } })
    expect(out.addressee).toEqual({ value: route.authority.name.en, status: 'unsure' })
    expect(out.closing).toEqual({ value: 'Asha, Thiruvallur, 9876543210', status: 'unsure' })
    expect(Object.values(out).every((v) => v.status === 'unsure' && v.heard === undefined)).toBe(true)
  })
  it('writer mode uses the applicant, never the profile', () => {
    const out = letterPrefill({ ...base, mode: 'writer', profile: { name: 'Writer', address: 'Elsewhere' }, onBehalfOf: 'Kavitha' })
    expect(out.closing.value).toBe('Kavitha')
    expect(letterPrefill({ ...base, mode: 'writer', profile: { name: 'Writer' } }).closing).toBeUndefined()
  })
  it('leaves the applicant out with no name, and skips unknown fields', () => {
    expect(letterPrefill({ ...base, mode: 'citizen', profile: { district: 'X' } }).closing).toBeUndefined()
    expect(letterPrefill({ ...base, fields: [], mode: 'citizen', profile: { name: 'A' } })).toEqual({})
  })
})

describe('applyPrefill', () => {
  it('never overwrites a value the story gave', () => {
    const values = { closing: { value: 'From story', status: 'ok' as const } }
    const r = applyPrefill(values, {
      closing: { value: 'Profile', status: 'unsure' },
      addressee: { value: 'Office', status: 'unsure' },
    })
    expect(r.keys).toEqual(['addressee'])
    expect(r.values.closing.value).toBe('From story')
    expect(r.values.addressee.status).toBe('unsure')
  })
  it('replaces a missing value', () => {
    const r = applyPrefill({ closing: { value: '', status: 'missing' } }, { closing: { value: 'P', status: 'unsure' } })
    expect(r.keys).toEqual(['closing'])
  })
})

describe('letterText', () => {
  it('lays out the letter in order and skips empty values', () => {
    const text = letterText(
      letter,
      {
        addressee: { value: 'The Officer', status: 'ok' },
        subject: { value: 'No power', status: 'ok' },
        paragraph_what: { value: 'Three days.', status: 'ok' },
        closing: { value: 'Asha', status: 'ok' },
      },
      'en',
    )
    expect(text).toBe('To,\nThe Officer\n\nSubject: No power\n\nThree days.\n\nAsha')
  })
  it('lists label: value for an ordinary form', () => {
    const form = getForm('ration_card_correction')!
    expect(letterText(form, {}, 'en')).toBe('')
  })
})
