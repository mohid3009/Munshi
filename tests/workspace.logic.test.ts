import { describe, expect, it } from 'vitest'
import { changedKeys, confirmableKeys, lengthSafeKeys, unresolvedRequired, warningKeys } from '../lib/app/workspaceLogic'
import { getForm } from '../lib/ai/forms'

describe('workspace logic', () => {
  it('finds changed keys', () => {
    const a = { x: { value: '1', status: 'ok' as const } }
    const b = { x: { value: '1', status: 'unsure' as const }, y: { value: '2', status: 'ok' as const } }
    expect(changedKeys(a, b)).toEqual(['x', 'y'])
  })
  it('never lets yes confirm a length-flagged field', () => {
    const v = { mobile: { value: '987', status: 'unsure' as const }, name: { value: 'a', status: 'unsure' as const } }
    expect(warningKeys(['length:mobile:3/10'], 'length')).toEqual(['mobile'])
    expect(confirmableKeys(['mobile', 'name'], v, ['length:mobile:3/10'])).toEqual(['name'])
  })
  it('lists unresolved required fields in form order', () => {
    const form = getForm('jansunwai_complaint')!
    const list = unresolvedRequired(form, {})
    expect(list.length).toBeGreaterThan(0)
    expect(list.every((f) => f.required)).toBe(true)
  })
})

import { printConfirmText } from '../lib/app/workspaceLogic'

describe('printConfirmText', () => {
  const t = (key: string, p: Record<string, string | number>) => `${key}|${JSON.stringify(p)}`
  it('uses the singular template for one gap and the plural for several', () => {
    expect(printConfirmText(t as never, ['a'])).toBe('readback.printConfirm|{"label":"a"}')
    expect(printConfirmText(t as never, ['a', 'b'])).toBe('readback.printConfirmMany|{"count":2,"labels":"a, b"}')
  })
})

describe('lengthSafeKeys', () => {
  it('never lets a 9-digit mobile pass a spoken yes', () => {
    const form = getForm('jansunwai_complaint')!
    const bad = { mobile: { value: '987654321', status: 'unsure' as const } }
    const good = { mobile: { value: '9876543210', status: 'unsure' as const } }
    expect(lengthSafeKeys(['mobile'], bad, form)).toEqual([])
    expect(lengthSafeKeys(['mobile'], good, form)).toEqual(['mobile'])
  })
})

import { confidenceLevel, fieldConcern, quickReplies, splitChanges, stepStates } from '../lib/app/workspaceLogic'

describe('chat helpers', () => {
  it('ticks steps in order', () => {
    expect(stepStates(['fill', 'describe'], 0).map((s) => s.state)).toEqual(['active', 'pending'])
    expect(stepStates(['fill', 'describe'], 1).map((s) => s.state)).toEqual(['done', 'active'])
    expect(stepStates(['fill', 'describe'], 2).map((s) => s.state)).toEqual(['done', 'done'])
  })
  it('puts confidence in words', () => {
    expect([0.9, 0.6, 0.2].map(confidenceLevel)).toEqual(['high', 'mid', 'low'])
  })
  it('splits first fills from corrections', () => {
    const next = {
      a: { value: 'x', status: 'ok' as const },
      b: { value: 'y', status: 'unsure' as const, previous: 'z' },
    }
    expect(splitChanges(['a', 'b'], next)).toEqual({ added: ['a'], replaced: ['b'] })
  })
  it('offers chips by state', () => {
    const base = { screen: 'filling', busy: false, hasPending: true, canUndo: false, firstTurn: false }
    expect(quickReplies(base)).toEqual(['yes', 'preview'])
    expect(quickReplies({ ...base, hasPending: false, canUndo: true })).toEqual(['undo', 'preview'])
    expect(quickReplies({ ...base, busy: true })).toEqual([])
    expect(quickReplies({ ...base, screen: 'listening', firstTurn: true })).toEqual(['sample'])
    expect(quickReplies({ ...base, screen: 'listening' })).toEqual([])
    expect(quickReplies({ ...base, screen: 'choosingForm' })).toEqual([])
  })
  it('flags a wrong-length mobile as a length concern, whatever its status', () => {
    const mobile = { key: 'mobile', type: 'digits', length: 10, required: true } as never
    expect(fieldConcern(mobile, { value: '987', status: 'ok' })).toEqual({ kind: 'length', got: 3, want: 10 })
    expect(fieldConcern(mobile, { value: '9876543210', status: 'ok' })).toBeNull()
    expect(fieldConcern(mobile, { value: '9876543210', status: 'unsure', previous: '1' })).toEqual({ kind: 'replaced' })
    expect(fieldConcern(mobile, undefined)).toEqual({ kind: 'missing' })
  })
})
