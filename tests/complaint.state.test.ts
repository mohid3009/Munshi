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
// ADR-019: the checklist continues to the basic questions, then the form-only screen.
const questions = run(checklist, { type: 'CHECKLIST_CONTINUE' })
const filling = run(questions, { type: 'QUESTIONS_DONE' })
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
  it('CHECKLIST_CONTINUE → questions with the fallback letter for a route without forms', () => {
    expect(questions.screen).toBe('questions')
    expect(questions.session?.formId).toBe('fallback_letter')
  })
  it('QUESTIONS_DONE questions → filling (the form-only screen), keeping the form', () => {
    expect(filling.screen).toBe('filling')
    expect(filling.session?.formId).toBe('fallback_letter')
  })
  it('answers on the questions use FILL_OK, CORRECTION and CONFIRM and stay on questions', () => {
    const filled = run(questions, { type: 'FILL_OK', values: { subject: { value: 'Power cut', status: 'unsure', heard: 'current illa' } } })
    expect(filled.screen).toBe('questions')
    expect(filled.session?.values.subject.status).toBe('unsure')
    const corrected = run(filled, { type: 'CORRECTION', fieldKey: 'subject', value: 'No power' })
    expect(corrected.session?.values.subject).toMatchObject({ value: 'No power', status: 'unsure', previous: 'Power cut' })
    const confirmed = run(corrected, { type: 'CONFIRM', fieldKey: 'subject' })
    expect(confirmed.session?.values.subject.status).toBe('ok')
    expect(confirmed.screen).toBe('questions')
  })
  it('BACK_TO_QUESTIONS from filling, describing, preview and printed keeps values and description', () => {
    const answered = run(questions, { type: 'CORRECTION', fieldKey: 'subject', value: 'S' }, { type: 'CONFIRM', fieldKey: 'subject' }, { type: 'QUESTIONS_DONE' })
    const describing = run(answered, { type: 'DESCRIBE_OK', description: 'd' })
    const preview = run(describing, { type: 'OPEN_PREVIEW' })
    const printed = run(preview, { type: 'PRINTED' })
    for (const s of [answered, describing, preview, printed]) {
      const back = run(s, { type: 'BACK_TO_QUESTIONS' })
      expect(back.screen).toBe('questions')
      expect(back.session?.values.subject).toEqual({ value: 'S', status: 'ok' })
      expect(back.description).toBe(s.description)
      expect(back.session?.status).toBe('filling') // a printed form is no longer the printed one
    }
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
    ['questions', questions], ['filling', filling], ['nextSteps', nextSteps], ['complaint', complaint],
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
    { label: 'FORM_DONE in questions', state: questions, event: { type: 'FORM_DONE' } },
    { label: 'QUESTIONS_DONE in checklist', state: checklist, event: { type: 'QUESTIONS_DONE' } },
    { label: 'QUESTIONS_DONE in filling', state: filling, event: { type: 'QUESTIONS_DONE' } },
    { label: 'QUESTIONS_DONE without a form', state: { ...questions, session: { ...questions.session!, formId: null } }, event: { type: 'QUESTIONS_DONE' } },
    { label: 'BACK_TO_QUESTIONS in questions', state: questions, event: { type: 'BACK_TO_QUESTIONS' } },
    { label: 'BACK_TO_QUESTIONS in checklist', state: checklist, event: { type: 'BACK_TO_QUESTIONS' } },
    { label: 'BACK_TO_QUESTIONS in listening', state: listening, event: { type: 'BACK_TO_QUESTIONS' } },
    { label: 'BACK_TO_QUESTIONS in nextSteps', state: nextSteps, event: { type: 'BACK_TO_QUESTIONS' } },
    { label: 'BACK_TO_QUESTIONS without a session', state: { ...filling, session: null }, event: { type: 'BACK_TO_QUESTIONS' } },
    { label: 'BACK_TO_QUESTIONS without a form', state: { ...filling, session: { ...filling.session!, formId: null } }, event: { type: 'BACK_TO_QUESTIONS' } },
    { label: 'DESCRIBE_OK in questions', state: questions, event: { type: 'DESCRIBE_OK', description: 'd' } },
    { label: 'OPEN_PREVIEW in questions', state: questions, event: { type: 'OPEN_PREVIEW' } },
    { label: 'API_ERROR in questions', state: questions, event: { type: 'API_ERROR' } },
    { label: 'CHECKLIST_CONTINUE in questions', state: questions, event: { type: 'CHECKLIST_CONTINUE' } },
    { label: 'CONFIRM of a field with no value in questions', state: questions, event: { type: 'CONFIRM', fieldKey: 'subject' } },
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

describe('NAVIGATE (URL routes)', () => {
  const stored = (over: Partial<SessionRecord>): SessionRecord => ({
    id: 'k9', createdAt: at, formId: null, values: {}, story: 'x', status: 'filling', trackStatus: 'draft', ...over,
  })
  const withRoute = stored({ routeId: 'tn_electricity_minnagam' })
  const withForm = stored({ routeId: 'tn_electricity_minnagam', formId: 'fallback_letter' })
  const printedS = stored({ formId: 'fallback_letter', status: 'printed' })
  const filed = stored({ routeId: 'tn_electricity_minnagam', formId: 'fallback_letter', trackStatus: 'filed' })
  const nav = (target: Extract<StateEvent, { type: 'NAVIGATE' }>['target'], session?: SessionRecord): StateEvent => ({ type: 'NAVIGATE', target, session })
  const landing = initialState()
  const language = run(landing, { type: 'START' })

  const legal: Array<{ label: string; state: AppState; event: StateEvent; screen: string; sessionId?: string }> = [
    { label: 'landing → language', state: landing, event: nav('language'), screen: 'language' },
    { label: 'language → landing', state: language, event: nav('landing'), screen: 'landing' },
    { label: 'setup → language', state: setup, event: nav('language'), screen: 'language' },
    { label: 'setup → landing', state: setup, event: nav('landing'), screen: 'landing' },
    { label: 'language → setup once a language is chosen', state: { ...language, uiLang: 'ta' }, event: nav('setup'), screen: 'setup' },
    { label: 'complaint → dashboard', state: complaint, event: nav('dashboard'), screen: 'dashboard' },
    { label: 'error → dashboard', state: run(suggesting, { type: 'API_ERROR' }), event: nav('dashboard'), screen: 'dashboard' },
    { label: 'dashboard → detail', state: dashboard, event: nav('complaint', stored({})), screen: 'complaint', sessionId: 'k9' },
    { label: 'dashboard → chat for a draft', state: dashboard, event: nav('listening', stored({})), screen: 'listening', sessionId: 'k9' },
    { label: 'dashboard → checklist with a route', state: dashboard, event: nav('checklist', withRoute), screen: 'checklist' },
    { label: 'dashboard → form with a form', state: dashboard, event: nav('filling', withForm), screen: 'filling' },
    { label: 'dashboard → preview with a form', state: dashboard, event: nav('preview', withForm), screen: 'preview' },
    { label: 'dashboard → next steps with a route', state: dashboard, event: nav('nextSteps', withRoute), screen: 'nextSteps' },
    { label: 'checklist → chat (back)', state: checklist, event: nav('listening', checklist.session!), screen: 'listening', sessionId: 'c1' },
    { label: 'complaint → detail of another', state: complaint, event: nav('complaint', stored({})), screen: 'complaint', sessionId: 'k9' },
    { label: 'filled complaint → form', state: complaint, event: nav('filling', complaint.session!), screen: 'filling' },
    { label: 'dashboard → questions with a form', state: dashboard, event: nav('questions', withForm), screen: 'questions' },
    { label: 'dashboard → questions with only a route', state: dashboard, event: nav('questions', withRoute), screen: 'questions' },
    { label: 'form → questions (back)', state: filling, event: nav('questions', filling.session!), screen: 'questions', sessionId: 'c1' },
    { label: 'questions → checklist (back)', state: questions, event: nav('checklist', questions.session!), screen: 'checklist', sessionId: 'c1' },
    { label: 'questions → form (forward)', state: questions, event: nav('filling', questions.session!), screen: 'filling', sessionId: 'c1' },
  ]
  for (const { label, state, event, screen, sessionId } of legal) {
    it(label, () => {
      const next = reducer(state, event)
      expect(next.screen).toBe(screen)
      if (sessionId) expect(next.session?.id).toBe(sessionId)
    })
  }

  it('loads the stored session as-is (nothing invented)', () => {
    const next = reducer(dashboard, nav('preview', withForm))
    expect(next.session).toBe(withForm)
    expect(next.suggestions).toBeNull()
    expect(next.description).toBeNull()
  })
  it('the same complaint keeps its description (like BACK_TO_FILLING)', () => {
    const describing = { ...filling, screen: 'preview' as const, description: 'desc' }
    const next = reducer(describing, nav('filling', describing.session!))
    expect(next.screen).toBe('filling')
    expect(next.description).toBe('desc')
  })
  it('/questions of a route without a form takes the route form, as CHECKLIST_CONTINUE does', () => {
    expect(reducer(dashboard, nav('questions', withRoute)).session?.formId).toBe('fallback_letter')
    expect(reducer(dashboard, nav('questions', withForm)).session).toBe(withForm)
  })
  it('/questions of a printed session marks it filling', () => {
    expect(reducer(dashboard, nav('questions', printedS)).session?.status).toBe('filling')
  })
  it('/form of a printed session marks it filling, as BACK_TO_FILLING does', () => {
    expect(reducer(dashboard, nav('filling', printedS)).session?.status).toBe('filling')
    expect(reducer(dashboard, nav('preview', printedS)).session?.status).toBe('printed')
  })
  it('keeps the error state out of the way when leaving', () => {
    const err = run(suggesting, { type: 'API_ERROR', message: 'upstream' })
    const next = reducer(err, nav('complaint', stored({})))
    expect(next.errorFrom).toBeNull()
    expect(next.errorMessage).toBeNull()
  })

  const illegal: Array<{ label: string; state: AppState; event: StateEvent }> = [
    { label: 'landing → setup without a language', state: landing, event: nav('setup') },
    { label: 'landing → dashboard (setup not done)', state: landing, event: nav('dashboard') },
    { label: 'setup → dashboard (setup not done)', state: setup, event: nav('dashboard') },
    { label: 'language → detail', state: language, event: nav('complaint', stored({})) },
    { label: 'landing → landing', state: landing, event: nav('landing') },
    { label: 'dashboard → landing (configured)', state: dashboard, event: nav('landing') },
    { label: 'dashboard → language (configured)', state: dashboard, event: nav('language') },
    { label: 'complaint → setup (configured)', state: complaint, event: nav('setup') },
    { label: 'dashboard → dashboard', state: dashboard, event: nav('dashboard') },
    { label: 'detail without a session', state: dashboard, event: nav('complaint') },
    { label: 'detail with an empty id', state: dashboard, event: nav('complaint', stored({ id: '' })) },
    { label: 'checklist without a route', state: dashboard, event: nav('checklist', stored({})) },
    { label: 'checklist with an unknown route', state: dashboard, event: nav('checklist', stored({ routeId: 'made_up_route' })) },
    { label: 'form without a form', state: dashboard, event: nav('filling', withRoute) },
    { label: 'preview without a form', state: dashboard, event: nav('preview', withRoute) },
    { label: 'next steps with neither route nor form', state: dashboard, event: nav('nextSteps', stored({})) },
    { label: 'next steps of a filed complaint', state: dashboard, event: nav('nextSteps', filed) },
    { label: 'questions with neither route nor form', state: dashboard, event: nav('questions', stored({})) },
    { label: 'questions with an unknown route and no form', state: dashboard, event: nav('questions', stored({ routeId: 'made_up_route' })) },
    { label: 'questions of a filed complaint', state: dashboard, event: nav('questions', filed) },
    { label: 'same screen, same complaint (questions)', state: questions, event: nav('questions', questions.session!) },
    { label: 'chat of a filed complaint', state: dashboard, event: nav('listening', filed) },
    { label: 'same screen, same complaint', state: complaint, event: nav('complaint', complaint.session!) },
  ]
  for (const { label, state, event } of illegal) {
    it(`no-op: ${label}`, () => {
      expect(reducer(state, event)).toBe(state)
    })
  }
})

describe('GO_LANDING (Home, after setup)', () => {
  const errored = run(suggesting, { type: 'API_ERROR', message: 'x' })
  const from: Array<[string, AppState]> = [
    ['dashboard', dashboard], ['listening', listening], ['checklist', checklist], ['questions', questions],
    ['filling', filling], ['nextSteps', nextSteps], ['complaint', complaint], ['error', errored],
  ]
  for (const [name, s] of from) {
    it(`from ${name}: shows the landing and keeps the session`, () => {
      const next = reducer(s, { type: 'GO_LANDING' })
      expect(next.screen).toBe('landing')
      expect(next.landingInApp).toBe(true)
      expect(next.session).toBe(s.session)
      expect(next.errorFrom).toBeNull()
    })
  }
  const home = reducer(checklist, { type: 'GO_LANDING' })
  it('START from that landing returns to the dashboard, not setup', () => {
    const next = reducer(home, { type: 'START' })
    expect(next.screen).toBe('dashboard')
    expect(next.landingInApp).toBe(false)
  })
  it('SET_LANG on that landing switches language only', () => {
    const next = reducer(home, { type: 'SET_LANG', uiLang: 'hi' })
    expect(next.screen).toBe('landing')
    expect(next.uiLang).toBe('hi')
  })
  it('Back (NAVIGATE) returns into the app with the session', () => {
    const toChecklist = reducer(home, { type: 'NAVIGATE', target: 'checklist', session: home.session! })
    expect(toChecklist.screen).toBe('checklist')
    expect(toChecklist.landingInApp).toBe(false)
    expect(toChecklist.session).toBe(home.session)
    const toDash = reducer(home, { type: 'NAVIGATE', target: 'dashboard' })
    expect(toDash.screen).toBe('dashboard')
    expect(toDash.landingInApp).toBe(false)
  })
  it('a first-time landing still goes to language and setup', () => {
    expect(reducer(initialState(), { type: 'START' }).screen).toBe('language')
    expect(reducer(initialState(), { type: 'SET_LANG', uiLang: 'ta' }).screen).toBe('setup')
  })
  const illegal: Array<{ label: string; state: AppState; event: StateEvent }> = [
    { label: 'GO_LANDING on a first-time landing', state: initialState(), event: { type: 'GO_LANDING' } },
    { label: 'GO_LANDING in language', state: run(initialState(), { type: 'START' }), event: { type: 'GO_LANDING' } },
    { label: 'GO_LANDING in setup', state: setup, event: { type: 'GO_LANDING' } },
    { label: 'GO_LANDING on the landing opened from the app', state: home, event: { type: 'GO_LANDING' } },
    { label: 'NAVIGATE to setup from that landing', state: home, event: { type: 'NAVIGATE', target: 'setup' } },
    { label: 'NAVIGATE to language from that landing', state: home, event: { type: 'NAVIGATE', target: 'language' } },
    { label: 'NAVIGATE to an unshowable screen from that landing', state: home, event: { type: 'NAVIGATE', target: 'preview', session: { ...home.session!, formId: null } } },
  ]
  for (const { label, state, event } of illegal) {
    it(`no-op: ${label}`, () => {
      expect(reducer(state, event)).toBe(state)
    })
  }
})
