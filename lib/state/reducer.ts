// The state machine of PRD 9.3, extended for the complaint assistant
// (docs/COMPLAINT-MODEL.md), as a pure reducer.
// landing --START--> language → setup → dashboard → listening → suggesting
//   → choosingForm → (ACCEPT_ROUTE) checklist → (CHECKLIST_CONTINUE) questions
//   (one basic question at a time; QUESTIONS_DONE) → filling (the form-only screen)
//   → describing → preview → printed; BACK_TO_QUESTIONS returns to the questions; FORM_DONE → nextSteps → (MARK_FILED)
//   complaint.
// Hydration (a returning user with a stored language) sends SET_LANG, which
// moves landing → setup exactly as it used to move language → setup; the
// follow-up SET_PROFILE / SET_MODE land on the dashboard. ACCEPT_FORM
// (choosingForm → filling) still works for direct form picks.
// error sits beside the networked states and RETRY returns to the previous state.
// NAVIGATE is the URL's way in (ADR-018): legal only where canShow() says so.
// GO_LANDING (the header's Home) shows the landing to a user who has finished setup;
// from there START, Back and Forward return into the app, never through setup again.
// Pure TypeScript: no React, no Node APIs, no randomness — ids and timestamps
// arrive in event payloads.
import { mergeValue, type FieldValue } from '../checks/merge'
import type { RouteSuggestion, Suggestion } from '../ai/schemas'
import { getRoute } from '../complaints'
import {
  addTimeline,
  formForRoute,
  setStatus,
  toggleChecklist,
  type ChecklistGroup,
  type ChecklistState,
  type ComplaintStatus,
  type TimelineEvent,
  type TimelineKind,
} from '../complaints/model'

export type ScreenState =
  | 'landing'
  | 'language'
  | 'setup'
  | 'dashboard'
  | 'listening'
  | 'suggesting'
  | 'choosingForm'
  | 'checklist'
  | 'questions'
  | 'filling'
  | 'describing'
  | 'preview'
  | 'printed'
  | 'nextSteps'
  | 'complaint'
  | 'error'

export type SessionStatus = 'filling' | 'printed'

/** Screens a URL can ask for (NAVIGATE); transient screens are reached only by their own events. */
export type NavTarget =
  | 'landing'
  | 'language'
  | 'setup'
  | 'dashboard'
  | 'listening'
  | 'complaint'
  | 'checklist'
  | 'questions'
  | 'filling'
  | 'preview'
  | 'nextSteps'

/**
 * A session record as stored in IndexedDB (PRD 10.2). A complaint is a session
 * with the optional tracking fields; records saved before they existed still
 * load (lib/complaints/model.ts normaliseSession fills the defaults).
 */
export interface SessionRecord {
  id: string
  createdAt: string // ISO 8601
  formId: string | null
  values: Record<string, FieldValue>
  story: string
  /** Print status of the form (unchanged meaning). */
  status: SessionStatus
  routeId?: string
  title?: string
  /** Reference number the portal or office gave; typed by the user. */
  referenceNo?: string
  filedAt?: string // ISO 8601
  /** Tracking status, set by the user; never fetched from a portal. */
  trackStatus?: ComplaintStatus
  timeline?: TimelineEvent[]
  checklist?: ChecklistState
  followUpAt?: string // ISO 8601
  /** Writer mode: whom this complaint is filed for. */
  onBehalfOf?: string
}

export type AppMode = 'citizen' | 'writer'

export interface WriterProfile {
  name: string
  licenceNo: string
  district: string
}

/** Citizen mode profile; every field optional (Settings). */
export interface CitizenProfile {
  name?: string
  mobile?: string
  district?: string
  address?: string
}

export type ComplaintPatch = Partial<Pick<SessionRecord, 'title' | 'referenceNo' | 'followUpAt' | 'onBehalfOf'>>

export interface AppState {
  screen: ScreenState
  uiLang: string | null
  mode: AppMode
  profile: WriterProfile | null
  offline: boolean
  /** Where RETRY returns to. */
  errorFrom: ScreenState | null
  errorMessage: string | null
  suggestions: Suggestion[] | null
  /** Route suggestions from /api/suggest (the complaint flow). */
  routes: RouteSuggestion[] | null
  description: string | null
  session: SessionRecord | null
  /** The landing was opened from inside the app (GO_LANDING): setup is done, the session kept. */
  landingInApp: boolean
}

export type StateEvent =
  | { type: 'START' }
  /** Home: the landing page, opened on demand by a user who has finished setup. */
  | { type: 'GO_LANDING' }
  | { type: 'SET_LANG'; uiLang: string }
  | { type: 'SET_PROFILE'; profile: WriterProfile }
  | { type: 'SET_MODE'; mode: AppMode }
  | { type: 'NEW_COMPLAINT'; sessionId: string; createdAt: string; onBehalfOf?: string }
  | { type: 'OPEN_COMPLAINT'; session: SessionRecord }
  | { type: 'BACK_TO_DASHBOARD' }
  | { type: 'SUBMIT_STORY'; story: string; sessionId?: string; createdAt?: string }
  | { type: 'SUGGESTIONS_OK'; suggestions: Suggestion[]; routes?: RouteSuggestion[] }
  | { type: 'SUGGESTIONS_FAIL' }
  | { type: 'ACCEPT_FORM'; formId: string }
  | { type: 'ACCEPT_ROUTE'; routeId: string }
  | { type: 'REJECT_FORM' }
  | { type: 'TOGGLE_CHECKLIST'; group: ChecklistGroup; key: string; done?: boolean }
  | { type: 'CHECKLIST_CONTINUE' }
  /** The guided questions are finished (or skipped): on to the form-only screen. */
  | { type: 'QUESTIONS_DONE' }
  /** From the form, preview or printed screens back to the questions; values are kept. */
  | { type: 'BACK_TO_QUESTIONS' }
  | { type: 'FILL_OK'; values: Record<string, FieldValue>; formId?: string }
  | { type: 'CONFIRM'; fieldKey?: string }
  | { type: 'CORRECTION'; fieldKey?: string; value?: string }
  | { type: 'DESCRIBE_OK'; description: string }
  | { type: 'OPEN_PREVIEW' }
  | { type: 'PRINTED' }
  | { type: 'FORM_DONE' }
  | { type: 'MARK_FILED'; at: string; referenceNo?: string }
  | {
      type: 'UPDATE_COMPLAINT'
      at: string
      patch?: ComplaintPatch
      status?: ComplaintStatus
      log?: { kind: Extract<TimelineKind, 'note' | 'followup'>; text?: string }
    }
  | { type: 'NEW_SESSION'; sessionId: string; createdAt: string }
  | { type: 'OPEN_SESSION'; session: SessionRecord }
  | { type: 'RESET_SESSION' }
  | { type: 'BACK_TO_FILLING' }
  | { type: 'RETRY' }
  | { type: 'OFFLINE' }
  | { type: 'ONLINE' }
  | { type: 'API_ERROR'; message?: string }
  /** URL routes (back/forward, refresh, deep link): move to a screen the session supports. */
  | { type: 'NAVIGATE'; target: NavTarget; session?: SessionRecord }

export function initialState(): AppState {
  return {
    screen: 'landing',
    uiLang: null,
    mode: 'citizen',
    profile: null,
    offline: false,
    errorFrom: null,
    errorMessage: null,
    suggestions: null,
    routes: null,
    description: null,
    session: null,
    landingInApp: false,
  }
}

/** Screens where Today/Settings may reopen or reset a session (FR-34). */
const REOPENABLE: ReadonlySet<ScreenState> = new Set([
  'listening', 'filling', 'describing', 'preview', 'printed', 'choosingForm',
])

/** Screens after setup: BACK_TO_DASHBOARD is legal from all of them. */
const IN_APP: ReadonlySet<ScreenState> = new Set([
  'listening', 'suggesting', 'choosingForm', 'checklist', 'questions', 'filling', 'describing',
  'preview', 'printed', 'nextSteps', 'complaint', 'error',
])

/** Before setup is finished: NAVIGATE moves only among these. */
const PRE_APP: ReadonlySet<ScreenState> = new Set(['landing', 'language', 'setup'])

/** FORM_DONE (on to next steps) and BACK_TO_QUESTIONS are legal from these. */
const FORM_SCREENS: ReadonlySet<ScreenState> = new Set(['filling', 'describing', 'preview', 'printed'])

function newSession(id: string, createdAt: string, story: string): SessionRecord {
  return { id, createdAt, formId: null, values: {}, story, status: 'filling' }
}

/** Where a stored complaint resumes. */
function resumeScreen(session: SessionRecord): ScreenState {
  if (session.trackStatus && session.trackStatus !== 'draft') return 'complaint'
  if (session.status === 'printed') return 'preview'
  if (session.formId) return 'filling'
  if (session.routeId) return 'checklist'
  return 'listening'
}

const CLEARED = { suggestions: null, routes: null, description: null, errorFrom: null, errorMessage: null }

/**
 * Legal events return a new state; illegal events are no-ops that return the
 * same state object. SET_LANG, SET_MODE, OFFLINE and ONLINE are legal in every
 * screen: the language is switchable from the header at any time (FR-1) and
 * offline is a banner, not a screen (ER-10).
 */
export function reducer(state: AppState, event: StateEvent): AppState {
  switch (event.type) {
    case 'START':
      // The landing page's only way forward (a new user picks a language next; a user who
      // came from the app goes back to the dashboard).
      if (state.screen !== 'landing') return state
      return state.landingInApp ? { ...state, screen: 'dashboard', landingInApp: false } : { ...state, screen: 'language' }
    case 'GO_LANDING':
      // Home: legal from every screen after setup. The session stays in memory and stored.
      return state.screen === 'dashboard' || IN_APP.has(state.screen)
        ? { ...state, screen: 'landing', landingInApp: true, errorFrom: null, errorMessage: null }
        : state
    case 'SET_LANG':
      // From the picker, or from hydration on the landing screen (a returning
      // user with a stored language); both continue into setup. On a landing opened
      // from the app it only switches the language.
      return state.screen === 'language' || (state.screen === 'landing' && !state.landingInApp)
        ? { ...state, uiLang: event.uiLang, screen: 'setup' }
        : { ...state, uiLang: event.uiLang }
    case 'SET_MODE':
      // In setup, choosing citizen or writer mode finishes setup.
      return state.screen === 'setup'
        ? { ...state, mode: event.mode, screen: 'dashboard' }
        : state.mode === event.mode ? state : { ...state, mode: event.mode }
    case 'OFFLINE':
      return { ...state, offline: true }
    case 'ONLINE':
      return { ...state, offline: false }
    case 'BACK_TO_DASHBOARD':
      // The session stays in memory (and in IndexedDB); only the screen changes.
      return IN_APP.has(state.screen)
        ? { ...state, screen: 'dashboard', errorFrom: null, errorMessage: null }
        : state
  }

  if (event.type === 'OPEN_SESSION' || event.type === 'RESET_SESSION') {
    if (!REOPENABLE.has(state.screen)) return state
    if (event.type === 'RESET_SESSION') {
      return { ...state, ...CLEARED, screen: 'listening', session: null }
    }
    const { session } = event // stored values are loaded as-is
    return {
      ...state,
      ...CLEARED,
      session,
      screen: session.status === 'printed' ? 'preview' : session.formId ? 'filling' : 'listening',
    }
  }

  if (event.type === 'NAVIGATE') return navigate(state, event.target, event.session)

  if (event.type === 'OPEN_COMPLAINT') {
    if (state.screen !== 'dashboard' && state.screen !== 'complaint') return state
    return { ...state, ...CLEARED, session: event.session, screen: resumeScreen(event.session) }
  }

  switch (state.screen) {
    case 'setup':
      if (event.type === 'SET_PROFILE') {
        return { ...state, profile: event.profile, screen: 'dashboard' }
      }
      return state

    case 'dashboard':
      if (event.type === 'NEW_COMPLAINT') {
        const fresh: SessionRecord = {
          ...newSession(event.sessionId, event.createdAt, ''),
          trackStatus: 'draft',
          checklist: { details: {}, documents: {} },
          ...(event.onBehalfOf ? { onBehalfOf: event.onBehalfOf } : {}),
        }
        return {
          ...state,
          ...CLEARED,
          screen: 'listening',
          session: addTimeline({ ...fresh, timeline: [] }, { at: event.createdAt, kind: 'created' }),
        }
      }
      return state

    case 'listening':
      if (event.type === 'SUBMIT_STORY') {
        return {
          ...state,
          screen: 'suggesting',
          session: state.session
            ? { ...state.session, story: event.story }
            : newSession(event.sessionId ?? '', event.createdAt ?? '', event.story),
        }
      }
      return state

    case 'suggesting':
      if (event.type === 'SUGGESTIONS_OK') {
        return { ...state, screen: 'choosingForm', suggestions: event.suggestions, routes: event.routes ?? null }
      }
      if (event.type === 'SUGGESTIONS_FAIL') {
        // FR-13: say what was heard and ask the writer to repeat.
        return { ...state, screen: 'listening' }
      }
      if (event.type === 'API_ERROR') {
        return { ...state, screen: 'error', errorFrom: 'suggesting', errorMessage: event.message ?? null }
      }
      return state

    case 'choosingForm':
      if (event.type === 'ACCEPT_FORM') {
        return {
          ...state,
          screen: 'filling',
          session: state.session
            ? { ...state.session, formId: event.formId }
            : { ...newSession('', '', ''), formId: event.formId },
        }
      }
      if (event.type === 'ACCEPT_ROUTE') {
        // Only catalogue routes: an unknown id is ignored, never invented.
        if (!state.session || !getRoute(event.routeId)) return state
        return {
          ...state,
          screen: 'checklist',
          session: {
            ...state.session,
            routeId: event.routeId,
            checklist: state.session.checklist ?? { details: {}, documents: {} },
          },
        }
      }
      if (event.type === 'REJECT_FORM') {
        return { ...state, screen: 'listening' }
      }
      return state

    case 'checklist':
      if (event.type === 'TOGGLE_CHECKLIST') {
        if (!state.session) return state
        return { ...state, session: toggleChecklist(state.session, event.group, event.key, event.done) }
      }
      if (event.type === 'CHECKLIST_CONTINUE') {
        const route = state.session?.routeId ? getRoute(state.session.routeId) : undefined
        if (!state.session || !route) return state
        // The route's own form, else the editable complaint letter (fallback_letter).
        // The basic questions come first; the form-only screen follows them.
        return { ...state, screen: 'questions', session: { ...state.session, formId: formForRoute(route) } }
      }
      return state

    case 'questions':
      if (event.type === 'QUESTIONS_DONE') {
        return state.session?.formId ? { ...state, screen: 'filling' } : state
      }
      // Answers use the form's own value events (FILL_OK, CORRECTION, CONFIRM): same merge
      // rules, and a value becomes ok only by an explicit CONFIRM.
      if (event.type !== 'FILL_OK' && event.type !== 'CONFIRM' && event.type !== 'CORRECTION') return state
    // falls through
    case 'filling':
      if (event.type === 'FILL_OK') {
        return {
          ...state,
          session: state.session
            ? {
                ...state.session,
                values: event.values,
                formId: event.formId ?? state.session.formId,
              }
            : {
                id: '',
                createdAt: '',
                formId: event.formId ?? null,
                values: event.values,
                story: '',
                status: 'filling',
              },
        }
      }
      if (event.type === 'CONFIRM') {
        const key = event.fieldKey
        if (!key || !state.session || !(key in state.session.values)) return state
        const current = state.session.values[key]
        return {
          ...state,
          session: {
            ...state.session,
            values: { ...state.session.values, [key]: { ...current, status: 'ok' } },
          },
        }
      }
      if (event.type === 'CORRECTION') {
        const { fieldKey, value } = event
        if (!fieldKey || value === undefined || !state.session) return state
        const merged = mergeValue(state.session.values[fieldKey], { value, status: 'unsure' })
        return {
          ...state,
          session: {
            ...state.session,
            values: { ...state.session.values, [fieldKey]: merged },
          },
        }
      }
      if (event.type === 'DESCRIBE_OK') {
        return { ...state, screen: 'describing', description: event.description }
      }
      if (event.type === 'API_ERROR') {
        return { ...state, screen: 'error', errorFrom: 'filling', errorMessage: event.message ?? null }
      }
      return formDone(state, event)

    case 'describing':
      if (event.type === 'DESCRIBE_OK') {
        return { ...state, description: event.description }
      }
      if (event.type === 'OPEN_PREVIEW') {
        return { ...state, screen: 'preview' }
      }
      if (event.type === 'API_ERROR') {
        return { ...state, screen: 'error', errorFrom: 'describing', errorMessage: event.message ?? null }
      }
      return formDone(state, event)

    case 'preview':
      if (event.type === 'BACK_TO_FILLING') {
        return { ...state, screen: 'filling' }
      }
      if (event.type === 'PRINTED') {
        return {
          ...state,
          screen: 'printed',
          session: state.session ? { ...state.session, status: 'printed' } : state.session,
        }
      }
      return formDone(state, event)

    case 'printed':
      if (event.type === 'BACK_TO_FILLING') {
        // Editing after a print: the form is no longer the printed one.
        return {
          ...state,
          screen: 'filling',
          session: state.session ? { ...state.session, status: 'filling' } : state.session,
        }
      }
      if (event.type === 'NEW_SESSION') {
        return {
          ...state,
          screen: 'listening',
          suggestions: null,
          routes: null,
          description: null,
          session: newSession(event.sessionId, event.createdAt, ''),
        }
      }
      return formDone(state, event)

    case 'nextSteps':
      if (event.type === 'MARK_FILED') {
        if (!state.session) return state
        const referenceNo = event.referenceNo?.trim()
        const filed = addTimeline(
          { ...state.session, trackStatus: 'filed', filedAt: event.at, ...(referenceNo ? { referenceNo } : {}) },
          { at: event.at, kind: 'filed', status: 'filed', ...(referenceNo ? { text: referenceNo } : {}) },
        )
        return { ...state, screen: 'complaint', session: filed }
      }
      return state

    case 'complaint':
      if (event.type === 'UPDATE_COMPLAINT') {
        const before = state.session
        if (!before) return state
        let next: SessionRecord = event.patch ? { ...before, ...event.patch } : before
        if (event.status) next = setStatus(next, event.status, event.at)
        if (event.log && (event.log.kind === 'followup' || event.log.text?.trim())) {
          const text = event.log.text?.trim()
          next = addTimeline(next, { at: event.at, kind: event.log.kind, ...(text ? { text } : {}) })
        }
        return next === before ? state : { ...state, session: next }
      }
      return state

    case 'error':
      if (event.type === 'RETRY') {
        return {
          ...state,
          screen: state.errorFrom ?? 'listening',
          errorFrom: null,
          errorMessage: null,
        }
      }
      return state

    default:
      return state
  }
}

/**
 * From a form screen: FORM_DONE → next steps (where to go, how, escalation);
 * BACK_TO_QUESTIONS → the questions, keeping values and description (a printed form is
 * no longer the printed one, as with BACK_TO_FILLING).
 */
function formDone(state: AppState, event: StateEvent): AppState {
  if (!FORM_SCREENS.has(state.screen) || !state.session) return state
  if (event.type === 'FORM_DONE') return { ...state, screen: 'nextSteps' }
  if (event.type === 'BACK_TO_QUESTIONS' && state.session.formId) {
    const session = state.session.status === 'printed' ? { ...state.session, status: 'filling' as const } : state.session
    return { ...state, screen: 'questions', session }
  }
  return state
}

/** Filed (or later) complaints are tracked; their chat and next steps are behind them. */
function tracked(session: SessionRecord): boolean {
  return !!session.trackStatus && session.trackStatus !== 'draft'
}

/** Whether a stored complaint has what a screen needs (nothing is filled in to make it fit). */
export function canShow(target: NavTarget, session: SessionRecord): boolean {
  switch (target) {
    case 'complaint':
      return true
    case 'listening':
      return !tracked(session)
    case 'checklist':
      return !!session.routeId && !!getRoute(session.routeId)
    case 'questions':
      return !tracked(session) && (!!session.formId || (!!session.routeId && !!getRoute(session.routeId)))
    case 'filling':
    case 'preview':
      return !!session.formId
    case 'nextSteps':
      return (!!session.routeId || !!session.formId) && !tracked(session)
    default:
      return false
  }
}

/**
 * NAVIGATE: the URL asks for a screen. Before setup is done only landing, language and
 * setup (with a language chosen) are reachable; after it, the dashboard always is and a
 * complaint screen only with a stored session (non-empty id) that supports it. The
 * session loads as-is, like OPEN_SESSION; only /form or /questions of a printed session
 * marks it filling again, exactly as BACK_TO_FILLING does, and /questions of a session with
 * a route but no form yet takes the route's form, as CHECKLIST_CONTINUE does. Anything else is a no-op.
 */
function navigate(state: AppState, target: NavTarget, session?: SessionRecord): AppState {
  if (state.screen === 'landing' && state.landingInApp) {
    // Back/Forward from a landing opened in the app: into the app, as if from the dashboard.
    if (target === 'dashboard') return { ...state, screen: 'dashboard', landingInApp: false }
    if (target === 'landing' || target === 'language' || target === 'setup') return state
    const next = navigate({ ...state, screen: 'dashboard' }, target, session)
    return next.screen === 'dashboard' ? state : { ...next, landingInApp: false }
  }
  if (PRE_APP.has(state.screen)) {
    if (state.screen === target) return state
    if (target === 'landing' || target === 'language') return { ...state, screen: target }
    if (target === 'setup' && state.uiLang) return { ...state, screen: 'setup' }
    return state
  }
  if (state.screen !== 'dashboard' && !IN_APP.has(state.screen)) return state
  if (target === 'dashboard') return reducer(state, { type: 'BACK_TO_DASHBOARD' })
  if (!session || !session.id || !canShow(target, session)) return state
  const same = state.session?.id === session.id
  if (same && state.screen === target) return state
  let next: SessionRecord =
    (target === 'filling' || target === 'questions') && session.status === 'printed' ? { ...session, status: 'filling' } : session
  // The questions need a form: the route's own, exactly as CHECKLIST_CONTINUE picks it.
  if (target === 'questions' && !next.formId) {
    const route = getRoute(next.routeId ?? '')
    if (route) next = { ...next, formId: formForRoute(route) }
  }
  return {
    ...state,
    // The same complaint keeps its in-memory description and suggestions (like BACK_TO_FILLING).
    ...(same ? { errorFrom: null, errorMessage: null } : CLEARED),
    session: next,
    screen: target,
  }
}
