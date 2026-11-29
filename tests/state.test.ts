import { describe, expect, it } from 'vitest'
import {
  initialState,
  reducer,
  type AppState,
  type StateEvent,
  type WriterProfile,
} from '../lib/state/reducer'

// PRD 9.3 state machine:
// language → setup → listening → suggesting → choosingForm → filling ⇄ confirming
// → describing → preview → printed → listening; error sits beside every
// networked state and RETRY returns to the previous state.

const profile: WriterProfile = { name: 'Suresh Kumar', licenceNo: 'UP1234', district: 'Lucknow' }

const base = initialState()
const withLang = reducer(base, { type: 'SET_LANG', uiLang: 'hi' }) // → setup
const listening = reducer(withLang, { type: 'SET_PROFILE', profile }) // → listening
const suggesting = reducer(listening, {
  type: 'SUBMIT_STORY',
  story: 'Pension chaar mahine se band hai',
  sessionId: 's1',
  createdAt: '2026-11-29T10:00:00Z',
})
const choosing = reducer(suggesting, {
  type: 'SUGGESTIONS_OK',
  suggestions: [{ formId: 'jansunwai_complaint', reason: 'पेंशन शिकायत', confidence: 0.86 }],
})
const filling = reducer(choosing, { type: 'ACCEPT_FORM', formId: 'jansunwai_complaint' })
const filled = reducer(filling, {
  type: 'FILL_OK',
  values: {
    mobile: {
      value: '9876543210',
      status: 'unsure',
      heard: 'nau aath saat chhe paanch chaar teen do ek shunya',
    },
  },
})
const describing = reducer(filled, {
  type: 'DESCRIBE_OK',
  description: 'आवेदिका राम देई की वृद्धावस्था पेंशन पाँच माह से बंद है।',
})
const preview = reducer(describing, { type: 'OPEN_PREVIEW' })
const printed = reducer(preview, { type: 'PRINTED' })

describe('happy path (PRD 9.3 + FR journey)', () => {
  it('starts at the language picker', () => {
    expect(base.screen).toBe('language')
    expect(base.session).toBeNull()
    expect(base.offline).toBe(false)
  })

  it('SET_LANG moves language → setup and stores the language', () => {
    expect(withLang.screen).toBe('setup')
    expect(withLang.uiLang).toBe('hi')
  })

  it('SET_PROFILE moves setup → listening', () => {
    expect(listening.screen).toBe('listening')
    expect(listening.profile).toEqual(profile)
  })

  it('SUBMIT_STORY moves listening → suggesting and opens the session', () => {
    expect(suggesting.screen).toBe('suggesting')
    expect(suggesting.session).toEqual({
      id: 's1',
      createdAt: '2026-11-29T10:00:00Z',
      formId: null,
      values: {},
      story: 'Pension chaar mahine se band hai',
      status: 'filling',
    })
  })

  it('SUGGESTIONS_OK moves suggesting → choosingForm', () => {
    expect(choosing.screen).toBe('choosingForm')
    expect(choosing.suggestions).toEqual([
      { formId: 'jansunwai_complaint', reason: 'पेंशन शिकायत', confidence: 0.86 },
    ])
  })

  it('ACCEPT_FORM moves choosingForm → filling and sets the form', () => {
    expect(filling.screen).toBe('filling')
    expect(filling.session?.formId).toBe('jansunwai_complaint')
  })

  it('FILL_OK stores values and stays in filling', () => {
    expect(filled.screen).toBe('filling')
    expect(filled.session?.values.mobile).toEqual({
      value: '9876543210',
      status: 'unsure',
      heard: 'nau aath saat chhe paanch chaar teen do ek shunya',
    })
  })

  it('CONFIRM marks the field ok and stays in filling (FR-22)', () => {
    const confirmed = reducer(filled, { type: 'CONFIRM', fieldKey: 'mobile' })
    expect(confirmed.screen).toBe('filling')
    expect(confirmed.session?.values.mobile?.status).toBe('ok')
  })

  it('CORRECTION merges through mergeValue and stays in filling (FR-22, FR-19)', () => {
    const corrected = reducer(filled, {
      type: 'CORRECTION',
      fieldKey: 'mobile',
      value: '9876543211',
    })
    expect(corrected.screen).toBe('filling')
    expect(corrected.session?.values.mobile).toEqual({
      value: '9876543211',
      status: 'unsure',
      // The local correction carries no heard: a stale source quote would be a
      // false trace for the new value; the next server round-trip re-earns it.
      previous: '9876543210',
    })
    expect(corrected.session?.values.mobile?.heard).toBeUndefined()
  })

  it('DESCRIBE_OK → describing, OPEN_PREVIEW → preview, PRINTED → printed', () => {
    expect(describing.screen).toBe('describing')
    expect(describing.description).toContain('वृद्धावस्था पेंशन')
    expect(preview.screen).toBe('preview')
    expect(printed.screen).toBe('printed')
    expect(printed.session?.status).toBe('printed')
  })

  it('NEW_SESSION from printed → listening with a fresh session', () => {
    const next = reducer(printed, {
      type: 'NEW_SESSION',
      sessionId: 's2',
      createdAt: '2026-11-29T10:05:00Z',
    })
    expect(next.screen).toBe('listening')
    expect(next.session).toEqual({
      id: 's2',
      createdAt: '2026-11-29T10:05:00Z',
      formId: null,
      values: {},
      story: '',
      status: 'filling',
    })
    expect(next.description).toBeNull()
    expect(next.suggestions).toBeNull()
  })

  it('REJECT_FORM from choosingForm → listening', () => {
    const rejected = reducer(choosing, { type: 'REJECT_FORM' })
    expect(rejected.screen).toBe('listening')
  })

  it('SUGGESTIONS_FAIL from suggesting → listening (FR-13: ask to repeat)', () => {
    const failed = reducer(suggesting, { type: 'SUGGESTIONS_FAIL' })
    expect(failed.screen).toBe('listening')
  })

  it('DESCRIBE_OK can regenerate while describing', () => {
    const again = reducer(describing, { type: 'DESCRIBE_OK', description: 'दूसरा विवरण।' })
    expect(again.screen).toBe('describing')
    expect(again.description).toBe('दूसरा विवरण।')
  })
})

describe('error handling (ER-11, ER-12)', () => {
  it('API_ERROR from filling → error and remembers where to return', () => {
    const errored = reducer(filled, { type: 'API_ERROR', message: 'timeout' })
    expect(errored.screen).toBe('error')
    expect(errored.errorFrom).toBe('filling')
    expect(errored.errorMessage).toBe('timeout')
  })

  it('API_ERROR also works from suggesting and describing', () => {
    expect(reducer(suggesting, { type: 'API_ERROR' }).errorFrom).toBe('suggesting')
    expect(reducer(describing, { type: 'API_ERROR' }).errorFrom).toBe('describing')
  })

  it('RETRY returns to the previous state and clears the error', () => {
    const errored = reducer(filled, { type: 'API_ERROR', message: 'timeout' })
    const retried = reducer(errored, { type: 'RETRY' })
    expect(retried.screen).toBe('filling')
    expect(retried.errorFrom).toBeNull()
    expect(retried.errorMessage).toBeNull()
  })

  it('RETRY twice is a no-op the second time', () => {
    const errored = reducer(suggesting, { type: 'API_ERROR' })
    const retried = reducer(errored, { type: 'RETRY' })
    expect(reducer(retried, { type: 'RETRY' })).toBe(retried)
  })

  it('the error text is never cleared by other legal events (ER-11)', () => {
    const errored = reducer(filled, { type: 'API_ERROR', message: 'timeout' })
    expect(reducer(errored, { type: 'OFFLINE' }).errorMessage).toBe('timeout')
  })
})

describe('global events (FR-1, ER-10)', () => {
  it('OFFLINE sets the flag without leaving the screen', () => {
    const off = reducer(filled, { type: 'OFFLINE' })
    expect(off.screen).toBe('filling')
    expect(off.offline).toBe(true)
  })

  it('ONLINE clears the flag', () => {
    expect(reducer(reducer(filled, { type: 'OFFLINE' }), { type: 'ONLINE' }).offline).toBe(false)
  })

  it('SET_LANG outside the picker switches language but keeps the screen (FR-1)', () => {
    const switched = reducer(filled, { type: 'SET_LANG', uiLang: 'ur' })
    expect(switched.screen).toBe('filling')
    expect(switched.uiLang).toBe('ur')
  })

  it('SET_LANG inside the picker moves to setup', () => {
    expect(reducer(base, { type: 'SET_LANG', uiLang: 'en' }).screen).toBe('setup')
  })
})

describe('illegal events are no-ops returning the same state', () => {
  const illegal: Array<{ label: string; state: AppState; event: StateEvent }> = [
    { label: 'SUBMIT_STORY in language', state: base, event: { type: 'SUBMIT_STORY', story: 'x' } },
    { label: 'SUGGESTIONS_OK in setup', state: withLang, event: { type: 'SUGGESTIONS_OK', suggestions: [] } },
    { label: 'ACCEPT_FORM in listening', state: listening, event: { type: 'ACCEPT_FORM', formId: 'f' } },
    { label: 'PRINTED in suggesting', state: suggesting, event: { type: 'PRINTED' } },
    { label: 'DESCRIBE_OK in choosingForm', state: choosing, event: { type: 'DESCRIBE_OK', description: 'd' } },
    { label: 'OPEN_PREVIEW in filling', state: filled, event: { type: 'OPEN_PREVIEW' } },
    { label: 'PRINTED in filling', state: filled, event: { type: 'PRINTED' } },
    { label: 'CONFIRM outside filling', state: listening, event: { type: 'CONFIRM', fieldKey: 'mobile' } },
    { label: 'FILL_OK in printed', state: printed, event: { type: 'FILL_OK', values: {} } },
    { label: 'NEW_SESSION outside printed', state: base, event: { type: 'NEW_SESSION', sessionId: 's9', createdAt: 'x' } },
    { label: 'SET_PROFILE outside setup', state: base, event: { type: 'SET_PROFILE', profile } },
    { label: 'RETRY outside error', state: listening, event: { type: 'RETRY' } },
    { label: 'REJECT_FORM in suggesting', state: suggesting, event: { type: 'REJECT_FORM' } },
  ]
  for (const { label, state, event } of illegal) {
    it(label, () => {
      expect(reducer(state, event)).toBe(state)
    })
  }
})

describe('purity', () => {
  it('never mutates the state it receives', () => {
    const fresh = initialState()
    const snapshot = JSON.stringify(fresh)
    reducer(fresh, { type: 'SET_LANG', uiLang: 'hi' })
    reducer(fresh, { type: 'OFFLINE' })
    expect(JSON.stringify(fresh)).toBe(snapshot)
    expect(fresh.screen).toBe('language')
  })
})
