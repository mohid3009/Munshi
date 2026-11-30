import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { sessionToRow } from '../lib/session/rows'

// Munshi is a website, not a PWA: public/sw.js only removes workers an earlier build installed.
const src = readFileSync('public/sw.js', 'utf8')

describe('legacy service worker cleanup', () => {
  it('handles no requests and caches nothing', () => {
    expect(src).not.toMatch(/addEventListener\(\s*['"]fetch['"]/)
    expect(src).not.toMatch(/cache\.(put|add|addAll)\(/)
  })
  it('clears its caches and unregisters itself', () => {
    expect(src).toMatch(/caches\.delete/)
    expect(src).toMatch(/registration\.unregister\(\)/)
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
