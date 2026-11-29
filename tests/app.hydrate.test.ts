import { describe, expect, it } from 'vitest'
import { hydrationEvents } from '../lib/app/hydrate'
import { DEFAULT_SETTINGS } from '../lib/session/store'

const writer = { name: 'A', licenceNo: '1', district: 'D' }

describe('hydrationEvents', () => {
  it('does nothing for a first launch', () => {
    expect(hydrationEvents(DEFAULT_SETTINGS)).toEqual([])
  })
  it('stops at setup when no writer is stored', () => {
    expect(hydrationEvents({ ...DEFAULT_SETTINGS, uiLang: 'hi' })).toEqual([{ type: 'SET_LANG', uiLang: 'hi' }])
  })
  it('restores language then profile for a returning user', () => {
    expect(hydrationEvents({ ...DEFAULT_SETTINGS, uiLang: 'ta', writer })).toEqual([
      { type: 'SET_LANG', uiLang: 'ta' },
      { type: 'SET_PROFILE', profile: writer },
    ])
  })
  it('a chosen mode skips setup (citizen without a writer profile)', () => {
    expect(hydrationEvents({ ...DEFAULT_SETTINGS, uiLang: 'ta', mode: 'citizen' })).toEqual([
      { type: 'SET_LANG', uiLang: 'ta' },
      { type: 'SET_MODE', mode: 'citizen' },
    ])
  })
  it('falls back to the picker for a removed language', () => {
    expect(hydrationEvents({ ...DEFAULT_SETTINGS, uiLang: 'ur' as never, writer })).toEqual([])
  })
})
