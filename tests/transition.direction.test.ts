import { describe, expect, it } from 'vitest'
import { transitionDirection as d } from '../lib/app/transition'

describe('transitionDirection', () => {
  it('moves forward along the journey', () => {
    expect(d('dashboard', 'listening')).toBe('forward')
    expect(d('listening', 'suggesting')).toBe('forward')
    expect(d('filling', 'describing')).toBe('forward')
    expect(d('checklist', 'questions')).toBe('forward')
    expect(d('questions', 'filling')).toBe('forward')
    expect(d('preview', 'nextSteps')).toBe('forward')
    expect(d('nextSteps', 'complaint')).toBe('forward')
    expect(d('landing', 'dashboard', 'START')).toBe('forward')
  })
  it('moves back when earlier or on explicit back events', () => {
    expect(d('preview', 'filling', 'BACK_TO_FILLING')).toBe('back')
    expect(d('filling', 'questions', 'BACK_TO_QUESTIONS')).toBe('back')
    expect(d('preview', 'questions', 'BACK_TO_QUESTIONS')).toBe('back')
    expect(d('questions', 'checklist')).toBe('back')
    expect(d('filling', 'dashboard', 'BACK_TO_DASHBOARD')).toBe('back')
    expect(d('complaint', 'dashboard')).toBe('back')
    expect(d('suggesting', 'listening')).toBe('back')
    expect(d('dashboard', 'landing', 'GO_LANDING')).toBe('back')
    expect(d('checklist', 'landing', 'GO_LANDING')).toBe('back')
  })
  it('fades for setup, errors, language and new sessions', () => {
    expect(d('landing', 'language')).toBe('fade')
    expect(d('language', 'setup')).toBe('fade')
    expect(d('setup', 'dashboard')).toBe('fade')
    expect(d('suggesting', 'error')).toBe('fade')
    expect(d('error', 'suggesting', 'RETRY')).toBe('fade')
    expect(d('language', 'setup', 'SET_LANG')).toBe('fade')
    expect(d('printed', 'listening', 'NEW_SESSION')).toBe('fade')
  })
})
