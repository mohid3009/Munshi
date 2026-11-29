// The state machine of PRD 9.3, as a pure reducer.
// language → setup → listening → suggesting → choosingForm → filling (with the
// confirm loop) → describing → preview → printed → listening; error sits
// beside the networked states and RETRY returns to the previous state.
// Pure TypeScript: no React, no Node APIs, no randomness — ids and timestamps
// arrive in event payloads.
import { mergeValue, type FieldValue } from '../checks/merge'
import type { Suggestion } from '../ai/schemas'

export type ScreenState =
  | 'language'
  | 'setup'
  | 'listening'
  | 'suggesting'
  | 'choosingForm'
  | 'filling'
  | 'describing'
  | 'preview'
  | 'printed'
  | 'error'

export type SessionStatus = 'filling' | 'printed'

/** A session record as stored in IndexedDB (PRD 10.2). */
export interface SessionRecord {
  id: string
  createdAt: string // ISO 8601
  formId: string | null
  values: Record<string, FieldValue>
  story: string
  status: SessionStatus
}

export interface WriterProfile {
  name: string
  licenceNo: string
  district: string
}

export interface AppState {
  screen: ScreenState
  uiLang: string | null
  profile: WriterProfile | null
  offline: boolean
  /** Where RETRY returns to. */
  errorFrom: ScreenState | null
  errorMessage: string | null
  suggestions: Suggestion[] | null
  description: string | null
  session: SessionRecord | null
}

export type StateEvent =
  | { type: 'SET_LANG'; uiLang: string }
  | { type: 'SET_PROFILE'; profile: WriterProfile }
  | { type: 'SUBMIT_STORY'; story: string; sessionId?: string; createdAt?: string }
  | { type: 'SUGGESTIONS_OK'; suggestions: Suggestion[] }
  | { type: 'SUGGESTIONS_FAIL' }
  | { type: 'ACCEPT_FORM'; formId: string }
  | { type: 'REJECT_FORM' }
  | { type: 'FILL_OK'; values: Record<string, FieldValue>; formId?: string }
  | { type: 'CONFIRM'; fieldKey?: string }
  | { type: 'CORRECTION'; fieldKey?: string; value?: string }
  | { type: 'DESCRIBE_OK'; description: string }
  | { type: 'OPEN_PREVIEW' }
  | { type: 'PRINTED' }
  | { type: 'NEW_SESSION'; sessionId: string; createdAt: string }
  | { type: 'RETRY' }
  | { type: 'OFFLINE' }
  | { type: 'ONLINE' }
  | { type: 'API_ERROR'; message?: string }

export function initialState(): AppState {
  return {
    screen: 'language',
    uiLang: null,
    profile: null,
    offline: false,
    errorFrom: null,
    errorMessage: null,
    suggestions: null,
    description: null,
    session: null,
  }
}

function newSession(id: string, createdAt: string, story: string): SessionRecord {
  return { id, createdAt, formId: null, values: {}, story, status: 'filling' }
}

/**
 * Legal events return a new state; illegal events are no-ops that return the
 * same state object. SET_LANG, OFFLINE and ONLINE are legal in every screen:
 * the language is switchable from the header at any time (FR-1) and offline is
 * a banner, not a screen (ER-10).
 */
export function reducer(state: AppState, event: StateEvent): AppState {
  switch (event.type) {
    case 'SET_LANG':
      return state.screen === 'language'
        ? { ...state, uiLang: event.uiLang, screen: 'setup' }
        : { ...state, uiLang: event.uiLang }
    case 'OFFLINE':
      return { ...state, offline: true }
    case 'ONLINE':
      return { ...state, offline: false }
  }

  switch (state.screen) {
    case 'setup':
      if (event.type === 'SET_PROFILE') {
        return { ...state, profile: event.profile, screen: 'listening' }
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
        return { ...state, screen: 'choosingForm', suggestions: event.suggestions }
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
      if (event.type === 'REJECT_FORM') {
        return { ...state, screen: 'listening' }
      }
      return state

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
      return state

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
      return state

    case 'preview':
      if (event.type === 'PRINTED') {
        return {
          ...state,
          screen: 'printed',
          session: state.session ? { ...state.session, status: 'printed' } : state.session,
        }
      }
      return state

    case 'printed':
      if (event.type === 'NEW_SESSION') {
        return {
          ...state,
          screen: 'listening',
          suggestions: null,
          description: null,
          session: newSession(event.sessionId, event.createdAt, ''),
        }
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
