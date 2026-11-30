import { describe, expect, it } from 'vitest'
import { pathToTarget, screenToPath, targetToPath, VIEW_TARGET, type RouteTarget } from '../lib/app/routes'
import type { ScreenState } from '../lib/state/reducer'

const s = { id: 's_abc_123' }

describe('screenToPath', () => {
  const table: Array<[ScreenState, string]> = [
    ['landing', '/'],
    ['language', '/language'],
    ['setup', '/setup'],
    ['dashboard', '/dashboard'],
    ['listening', '/complaints/new'],
    ['suggesting', '/complaints/new'],
    ['choosingForm', '/complaints/new'],
    ['checklist', '/complaints/s_abc_123/checklist'],
    ['questions', '/complaints/s_abc_123/questions'],
    ['filling', '/complaints/s_abc_123/form'],
    ['describing', '/complaints/s_abc_123/form'],
    ['preview', '/complaints/s_abc_123/preview'],
    ['printed', '/complaints/s_abc_123/preview'],
    ['nextSteps', '/complaints/s_abc_123/next-steps'],
    ['complaint', '/complaints/s_abc_123'],
  ]
  it.each(table)('%s → %s', (screen, path) => {
    expect(screenToPath(screen, s)).toBe(path)
  })
  it('error shares the path of the screen it came from', () => {
    expect(screenToPath('error', s, 'suggesting')).toBe('/complaints/new')
    expect(screenToPath('error', s, 'filling')).toBe('/complaints/s_abc_123/form')
    expect(screenToPath('error', s, 'describing')).toBe('/complaints/s_abc_123/form')
    expect(screenToPath('error', s, null)).toBe('/complaints/new')
  })
  it('the chat path stays /complaints/new even with a session', () => {
    expect(screenToPath('listening', null)).toBe('/complaints/new')
  })
  it('an id-bound screen with no id is still the unsaved chat', () => {
    expect(screenToPath('filling', null)).toBe('/complaints/new')
    expect(screenToPath('complaint', { id: '' })).toBe('/complaints/new')
  })
  it('encodes odd characters in ids', () => {
    expect(screenToPath('complaint', { id: 'a b/c?d#e%' })).toBe('/complaints/a%20b%2Fc%3Fd%23e%25')
  })
})

describe('pathToTarget', () => {
  const table: Array<[string, RouteTarget | null]> = [
    ['/', { view: 'landing' }],
    ['/language', { view: 'language' }],
    ['/setup', { view: 'setup' }],
    ['/dashboard', { view: 'dashboard' }],
    ['/complaints/new', { view: 'new' }],
    ['/complaints/x1', { view: 'complaint', id: 'x1' }],
    ['/complaints/x1/checklist', { view: 'checklist', id: 'x1' }],
    ['/complaints/x1/questions', { view: 'questions', id: 'x1' }],
    ['/complaints/x1/form', { view: 'form', id: 'x1' }],
    ['/complaints/x1/preview', { view: 'preview', id: 'x1' }],
    ['/complaints/x1/next-steps', { view: 'nextSteps', id: 'x1' }],
    // trailing slashes
    ['/dashboard/', { view: 'dashboard' }],
    ['/complaints/x1/form/', { view: 'form', id: 'x1' }],
    ['//', { view: 'landing' }],
    // unknown
    ['/complaints', null],
    ['/complaints/', null],
    ['/complaints/new/form', null],
    ['/complaints/new/questions', null],
    ['/complaints/x1/nope', null],
    ['/complaints/x1/form/extra', null],
    ['/complaints//form', null],
    ['/Dashboard', null],
    ['/privacy', null],
    ['/nope', null],
    ['/complaints/x1/constructor', null],
    ['/complaints/x1/toString', null],
    ['/complaints/%E0%A4', null], // malformed escape
    ['dashboard', null],
  ]
  it.each(table)('%s', (path, target) => {
    expect(pathToTarget(path)).toEqual(target)
  })
  it('decodes ids', () => {
    expect(pathToTarget('/complaints/a%20b%2Fc%3Fd%23e%25/form')).toEqual({ view: 'form', id: 'a b/c?d#e%' })
    expect(pathToTarget('/complaints/%E0%AE%A4')).toEqual({ view: 'complaint', id: 'த' })
  })
})

describe('round trips', () => {
  const ids = ['s_m3x9k2_a1b2c3', 'a b', 'x/y', '100%', 'த', 'new-ish', '?#&=']
  it('target → path → target is the identity', () => {
    for (const id of ids) {
      for (const view of ['complaint', 'checklist', 'questions', 'form', 'preview', 'nextSteps'] as const) {
        expect(pathToTarget(targetToPath({ view, id }))).toEqual({ view, id })
      }
    }
    for (const view of ['landing', 'language', 'setup', 'dashboard', 'new'] as const) {
      expect(pathToTarget(targetToPath({ view }))).toEqual({ view })
    }
  })
  it('every screen path parses back to a view whose target is reachable', () => {
    const screens: ScreenState[] = ['landing', 'language', 'setup', 'dashboard', 'listening', 'suggesting', 'choosingForm', 'checklist', 'questions', 'filling', 'describing', 'preview', 'printed', 'nextSteps', 'complaint']
    for (const screen of screens) {
      const t = pathToTarget(screenToPath(screen, s))
      expect(t, screen).not.toBeNull()
      expect(VIEW_TARGET[t!.view]).toBeTruthy()
    }
  })
})
