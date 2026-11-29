// Complaint-assistant transitions of the reducer (docs/COMPLAINT-MODEL.md).
import { describe, expect, it } from 'vitest'
import { initialState, reducer, type AppState, type SessionRecord, type StateEvent } from '../lib/state/reducer'

const at = '2026-11-30T09:00:00Z'
const run = (s: AppState, ...events: StateEvent[]) => events.reduce(reducer, s)

const setup = run(initialState(), { type: 'SET_LANG', uiLang: 'ta' })
const dashboard = run(setup, { type: 'SET_MODE', mode: 'citizen' })
const listening = run(dashboard, { type: 'NEW_COMPLAINT', sessionId: 'c1', createdAt: at })
const suggesting = run(listening, { type: 'SUBMIT_STORY', story: 'current illa 3 naala' })
const choosing = run(suggesting, {
  type: 'SUGGESTIONS_OK',
  suggestions: [{ formId: 'fallback_letter', reason: 'r', confidence: 0.9 }],
  routes: [{ routeId: 'tn_electricity_minnagam', reason: 'r', confidence: 0.9 }],
})
const checklist = run(choosing, { type: 'ACCEPT_ROUTE', routeId: 'tn_electricity_minnagam' })
const filling = run(checklist, { type: 'CHECKLIST_CONTINUE' })
const nextSteps = run(filling, { type: 'FORM_DONE' })
const complaint = run(nextSteps, { type: 'MARK_FILED', at: '2026-11-30T10:00:00Z', referenceNo: ' MN-123 ' })

describe('complaint journey', () => {
  it('SET_MODE in setup → dashboard (citizen finishes setup)', () => {
    expect(dashboard.screen).toBe('dashboard')
    expect(dashboard.mode).toBe('citizen')
  })
  it('NEW_COMPLAINT dashboard → listening, draft with a created event', () => {
    expect(listening.screen).toBe('listening')
    expect(listening.session).toMatchObject({ id: 'c1', trackStatus: 'draft', checklist: { details: {}, documents: {} } })
    expect(listening.session?.timeline?.[0]).toMatchObject({ kind: 'created', at })
  })
  it('NEW_COMPLAINT carries onBehalfOf in writer mode', () => {
    const w = run(dashboard, { type: 'NEW_COMPLAINT', sessionId: 'c2', createdAt: at, onBehalfOf: 'Selvi' })
    expect(w.session?.onBehalfOf).toBe('Selvi')
  })
  it('SUGGESTIONS_OK stores the routes', () => {
    expect(choosing.screen).toBe('choosingForm')
    expect(choosing.routes?.[0]?.routeId).toBe('tn_electricity_minnagam')
  })
  it('ACCEPT_ROUTE choosingForm → checklist and sets routeId', () => {
    expect(checklist.screen).toBe('checklist')
    expect(checklist.session?.routeId).toBe('tn_electricity_minnagam')
  })
  it('TOGGLE_CHECKLIST ticks and flips an item, staying on checklist', () => {
    const ticked = run(checklist, { type: 'TOGGLE_CHECKLIST', group: 'details', key: 'name_contact' })
    expect(ticked.screen).toBe('checklist')
    expect(ticked.session?.checklist?.details.name_contact).toBe(true)
    const unticked = run(ticked, { type: 'TOGGLE_CHECKLIST', group: 'details', key: 'name_contact' })
    expect(unticked.session?.checklist?.details.name_contact).toBe(false)
    expect(run(checklist, { type: 'TOGGLE_CHECKLIST', group: 'documents', key: 'doc_0', done: true }).session?.checklist?.documents.doc_0).toBe(true)
  })
  it('CHECKLIST_CONTINUE → filling with the fallback letter for a route without forms', () => {
    expect(filling.screen).toBe('filling')
    expect(filling.session?.formId).toBe('fallback_letter')
  })
  it('FORM_DONE from filling, describing, preview and printed → nextSteps', () => {
    expect(nextSteps.screen).toBe('nextSteps')
    const describing = run(filling, { type: 'DESCRIBE_OK', description: 'd' })
    const preview = run(describing, { type: 'OPEN_PREVIEW' })
    const printed = run(preview, { type: 'PRINTED' })
    for (const s of [describing, preview, printed]) expect(run(s, { type: 'FORM_DONE' }).screen).toBe('nextSteps')
  })
  it('MARK_FILED nextSteps → complaint: filed, trimmed reference, filed event', () => {
    expect(complaint.screen).toBe('complaint')
    expect(complaint.session).toMatchObject({ trackStatus: 'filed', referenceNo: 'MN-123', filedAt: '2026-11-30T10:00:00Z' })
    expect(complaint.session?.timeline?.at(-1)).toMatchObject({ id: 'e2', kind: 'filed', status: 'filed', text: 'MN-123' })
  })
  it('MARK_FILED without a reference stores none', () => {
    const s = run(nextSteps, { type: 'MARK_FILED', at, referenceNo: '  ' })
    expect(s.session?.referenceNo).toBeUndefined()
    expect(s.session?.trackStatus).toBe('filed')
  })
})

describe('UPDATE_COMPLAINT (complaint screen)', () => {
  it('status change appends a status event; escalated uses its own kind', () => {
    const s = run(complaint, { type: 'UPDATE_COMPLAINT', at, status: 'in_progress' })
    expect(s.session?.trackStatus).toBe('in_progress')
    expect(s.session?.timeline?.at(-1)).toMatchObject({ kind: 'status', status: 'in_progress' })
    const e = run(s, { type: 'UPDATE_COMPLAINT', at, status: 'escalated' })
    expect(e.session?.timeline?.at(-1)).toMatchObject({ kind: 'escalated', status: 'escalated' })
  })
  it('patch, note and followup', () => {
    const s = run(complaint, {
      type: 'UPDATE_COMPLAINT',
      at,
      patch: { title: 'No power', followUpAt: '2026-12-07T00:00:00Z' },
      log: { kind: 'note', text: ' called again ' },
    })
    expect(s.session).toMatchObject({ title: 'No power', followUpAt: '2026-12-07T00:00:00Z' })
    expect(s.session?.timeline?.at(-1)).toMatchObject({ kind: 'note', text: 'called again' })
    expect(run(s, { type: 'UPDATE_COMPLAINT', at, log: { kind: 'followup' } }).session?.timeline?.at(-1)?.kind).toBe('followup')
  })
  it('same status, empty note or nothing: same state object', () => {
    expect(run(complaint, { type: 'UPDATE_COMPLAINT', at, status: 'filed' })).toBe(complaint)
    expect(run(complaint, { type: 'UPDATE_COMPLAINT', at, log: { kind: 'note', text: ' ' } })).toBe(complaint)
    expect(run(complaint, { type: 'UPDATE_COMPLAINT', at })).toBe(complaint)
  })
})

describe('BACK_TO_DASHBOARD and OPEN_COMPLAINT', () => {
  const inApp: Array<[string, AppState]> = [
    ['listening', listening], ['suggesting', suggesting], ['choosingForm', choosing], ['checklist', checklist],
    ['filling', filling], ['nextSteps', nextSteps], ['complaint', complaint],
    ['error', run(suggesting, { type: 'API_ERROR', message: 'x' })],
  ]
  for (const [name, s] of inApp) {
    it(`BACK_TO_DASHBOARD from ${name} keeps the session`, () => {
      const next = reducer(s, { type: 'BACK_TO_DASHBOARD' })
      expect(next.screen).toBe('dashboard')
      expect(next.session).toBe(s.session)
      expect(next.errorFrom).toBeNull()
    })
  }

  const stored = (over: Partial<SessionRecord>): SessionRecord => ({
    id: 'c9', createdAt: at, formId: null, values: {}, story: 's', status: 'filling', trackStatus: 'draft', ...over,
  })
  const cases: Array<[string, Partial<SessionRecord>, string]> = [
    ['tracked → complaint', { trackStatus: 'in_progress' }, 'complaint'],
    ['printed draft → preview', { status: 'printed' }, 'preview'],
    ['draft with form → filling', { formId: 'fallback_letter', routeId: 'tn_ration_pds' }, 'filling'],
    ['draft with route → checklist', { routeId: 'tn_ration_pds' }, 'checklist'],
    ['draft with story only → listening', {}, 'listening'],
    ['old record without trackStatus → listening', { trackStatus: undefined }, 'listening'],
  ]
  for (const [label, over, screen] of cases) {
    it(`OPEN_COMPLAINT ${label}`, () => {
      const s = stored(over)
      const next = reducer(dashboard, { type: 'OPEN_COMPLAINT', session: s })
      expect(next.screen).toBe(screen)
      expect(next.session).toBe(s)
      expect(next.routes).toBeNull()
    })
  }
  it('OPEN_COMPLAINT also works from the complaint screen', () => {
    expect(reducer(complaint, { type: 'OPEN_COMPLAINT', session: stored({ trackStatus: 'resolved' }) }).screen).toBe('complaint')
  })
  it('SET_MODE outside setup changes mode only; same mode is a no-op', () => {
    const w = reducer(filling, { type: 'SET_MODE', mode: 'writer' })
    expect(w.screen).toBe('filling')
    expect(w.mode).toBe('writer')
    expect(reducer(filling, { type: 'SET_MODE', mode: 'citizen' })).toBe(filling)
  })
})

describe('illegal complaint events return the same state', () => {
  const s = (over: Partial<SessionRecord>): SessionRecord => ({
    id: 'x', createdAt: at, formId: null, values: {}, story: '', status: 'filling', ...over,
  })
  const noSession = { ...checklist, session: null }
  const illegal: Array<{ label: string; state: AppState; event: StateEvent }> = [
    { label: 'BACK_TO_DASHBOARD in language', state: initialState(), event: { type: 'BACK_TO_DASHBOARD' } },
    { label: 'BACK_TO_DASHBOARD in setup', state: setup, event: { type: 'BACK_TO_DASHBOARD' } },
    { label: 'BACK_TO_DASHBOARD in dashboard', state: dashboard, event: { type: 'BACK_TO_DASHBOARD' } },
    { label: 'NEW_COMPLAINT in listening', state: listening, event: { type: 'NEW_COMPLAINT', sessionId: 'z', createdAt: at } },
    { label: 'NEW_COMPLAINT in setup', state: setup, event: { type: 'NEW_COMPLAINT', sessionId: 'z', createdAt: at } },
    { label: 'OPEN_COMPLAINT in filling', state: filling, event: { type: 'OPEN_COMPLAINT', session: s({}) } },
    { label: 'OPEN_COMPLAINT in setup', state: setup, event: { type: 'OPEN_COMPLAINT', session: s({}) } },
    { label: 'ACCEPT_ROUTE with an unknown id', state: choosing, event: { type: 'ACCEPT_ROUTE', routeId: 'made_up_route' } },
    { label: 'ACCEPT_ROUTE in listening', state: listening, event: { type: 'ACCEPT_ROUTE', routeId: 'tn_ration_pds' } },
    { label: 'TOGGLE_CHECKLIST in filling', state: filling, event: { type: 'TOGGLE_CHECKLIST', group: 'details', key: 'k' } },
    { label: 'TOGGLE_CHECKLIST without a session', state: noSession, event: { type: 'TOGGLE_CHECKLIST', group: 'details', key: 'k' } },
    { label: 'CHECKLIST_CONTINUE in choosingForm', state: choosing, event: { type: 'CHECKLIST_CONTINUE' } },
    { label: 'CHECKLIST_CONTINUE without a session', state: noSession, event: { type: 'CHECKLIST_CONTINUE' } },
    { label: 'FORM_DONE in checklist', state: checklist, event: { type: 'FORM_DONE' } },
    { label: 'FORM_DONE in listening', state: listening, event: { type: 'FORM_DONE' } },
    { label: 'FORM_DONE without a session', state: { ...filling, session: null }, event: { type: 'FORM_DONE' } },
    { label: 'MARK_FILED in filling', state: filling, event: { type: 'MARK_FILED', at } },
    { label: 'MARK_FILED in complaint', state: complaint, event: { type: 'MARK_FILED', at } },
    { label: 'MARK_FILED without a session', state: { ...nextSteps, session: null }, event: { type: 'MARK_FILED', at } },
    { label: 'UPDATE_COMPLAINT in nextSteps', state: nextSteps, event: { type: 'UPDATE_COMPLAINT', at, status: 'resolved' } },
    { label: 'UPDATE_COMPLAINT in dashboard', state: dashboard, event: { type: 'UPDATE_COMPLAINT', at, status: 'resolved' } },
    { label: 'SUBMIT_STORY in dashboard', state: dashboard, event: { type: 'SUBMIT_STORY', story: 'x' } },
    { label: 'RESET_SESSION in dashboard', state: dashboard, event: { type: 'RESET_SESSION' } },
    { label: 'RETRY in nextSteps', state: nextSteps, event: { type: 'RETRY' } },
  ]
  for (const { label, state, event } of illegal) {
    it(label, () => {
      expect(reducer(state, event)).toBe(state)
    })
  }
})
