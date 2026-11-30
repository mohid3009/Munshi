// URL routes mirror the state machine (ADR-018). Pure: no window, no React.
// The reducer stays the single source of truth; a path is only a mirror of the
// screen (outbound) and a request to move there (inbound, via NAVIGATE).
import type { NavTarget, ScreenState } from '../state/reducer'

export const SITE_TITLE = 'Munshi: find the right office for your complaint in Tamil Nadu'

export type View =
  | 'landing'
  | 'language'
  | 'setup'
  | 'dashboard'
  | 'new'
  | 'complaint'
  | 'checklist'
  | 'questions'
  | 'form'
  | 'preview'
  | 'nextSteps'

export interface RouteTarget {
  view: View
  /** Local complaint id (decoded) for the /complaints/[id]/... views. */
  id?: string
}

/** Screens before the app proper: a configured user never stays on these. */
export const PRE_APP_VIEWS: ReadonlySet<View> = new Set(['landing', 'language', 'setup'])

const SUB: Record<string, View> = { checklist: 'checklist', questions: 'questions', form: 'form', preview: 'preview', 'next-steps': 'nextSteps' }
const SUB_PATH: Partial<Record<View, string>> = { checklist: 'checklist', questions: 'questions', form: 'form', preview: 'preview', nextSteps: 'next-steps' }

const SCREEN_VIEW: Record<ScreenState, View> = {
  landing: 'landing',
  language: 'language',
  setup: 'setup',
  dashboard: 'dashboard',
  listening: 'new',
  suggesting: 'new',
  choosingForm: 'new',
  error: 'new', // replaced by errorFrom's view below
  checklist: 'checklist',
  questions: 'questions',
  filling: 'form',
  describing: 'form',
  preview: 'preview',
  printed: 'preview',
  nextSteps: 'nextSteps',
  complaint: 'complaint',
}

/** The reducer target a view asks for (NAVIGATE). */
export const VIEW_TARGET: Record<View, NavTarget> = {
  landing: 'landing',
  language: 'language',
  setup: 'setup',
  dashboard: 'dashboard',
  new: 'listening',
  complaint: 'complaint',
  checklist: 'checklist',
  questions: 'questions',
  form: 'filling',
  preview: 'preview',
  nextSteps: 'nextSteps',
}

export function viewOf(screen: ScreenState, errorFrom?: ScreenState | null): View {
  return screen === 'error' ? SCREEN_VIEW[errorFrom && errorFrom !== 'error' ? errorFrom : 'listening'] : SCREEN_VIEW[screen]
}

export function targetToPath({ view, id }: RouteTarget): string {
  switch (view) {
    case 'landing':
      return '/'
    case 'language':
    case 'setup':
    case 'dashboard':
      return `/${view}`
    case 'new':
      return '/complaints/new'
    default: {
      // An id-bound screen without a stored id is still the unsaved chat.
      if (!id) return '/complaints/new'
      const base = `/complaints/${encodeURIComponent(id)}`
      const sub = SUB_PATH[view]
      return sub ? `${base}/${sub}` : base
    }
  }
}

/** Outbound: the path that mirrors a screen. Transient screens share their parent's path. */
export function screenToPath(
  screen: ScreenState,
  session: { id: string } | null | undefined,
  errorFrom?: ScreenState | null,
): string {
  return targetToPath({ view: viewOf(screen, errorFrom), id: session?.id || undefined })
}

/** Inbound: what a pathname asks for, or null when it is not an app route (404). */
export function pathToTarget(pathname: string): RouteTarget | null {
  if (!pathname.startsWith('/')) return null
  const trimmed = pathname.replace(/\/+$/, '')
  if (trimmed === '') return { view: 'landing' }
  const raw = trimmed.slice(1).split('/')
  let parts: string[]
  try {
    parts = raw.map((p) => decodeURIComponent(p))
  } catch {
    return null // malformed escape
  }
  if (parts.some((p) => p === '')) return null
  const [a, b, c, ...rest] = parts
  if (rest.length > 0) return null
  if (parts.length === 1 && (a === 'language' || a === 'setup' || a === 'dashboard')) return { view: a }
  if (a !== 'complaints' || b === undefined) return null
  if (b === 'new') return c === undefined ? { view: 'new' } : null
  if (c === undefined) return { view: 'complaint', id: b }
  const view = Object.prototype.hasOwnProperty.call(SUB, c) ? SUB[c] : undefined
  return view ? { view, id: b } : null
}
