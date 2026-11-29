import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { sessionToRow } from '../lib/session/rows'

// Load the plain-JS worker and pull out its bypass predicate.
const src = readFileSync('public/sw.js', 'utf8')
const shouldHandle = new Function(`${src.split('self.addEventListener')[0]}; return shouldHandle`)() as (
  r: { method: string; url: string },
  origin: string,
) => boolean

const O = 'https://munshi.test'
describe('sw bypass', () => {
  it('handles same-origin GET pages and assets', () => {
    expect(shouldHandle({ method: 'GET', url: `${O}/` }, O)).toBe(true)
    expect(shouldHandle({ method: 'GET', url: `${O}/_next/static/a.js` }, O)).toBe(true)
  })
  it('never touches villager data paths', () => {
    expect(shouldHandle({ method: 'POST', url: `${O}/api/fill` }, O)).toBe(false)
    expect(shouldHandle({ method: 'GET', url: `${O}/api/health` }, O)).toBe(false)
    expect(shouldHandle({ method: 'POST', url: `${O}/` }, O)).toBe(false)
    expect(shouldHandle({ method: 'GET', url: 'https://x.test/a' }, O)).toBe(false)
  })
})

describe('sessionToRow', () => {
  const base = { id: 's1', createdAt: '2026-01-01T00:00:00Z', story: '', status: 'filling' as const }
  it('picks the villager name and form name', () => {
    const r = sessionToRow(
      { ...base, formId: 'jansunwai_complaint', values: { applicant_name: { value: ' Ram ', status: 'ok' } } },
      'en',
    )
    expect(r.name).toBe('Ram')
    expect(r.formName).toBeTruthy()
  })
  it('has no name or form before they exist', () => {
    const r = sessionToRow({ ...base, formId: null, values: {} }, 'hi')
    expect(r.name).toBeNull()
    expect(r.formName).toBeNull()
  })
})
