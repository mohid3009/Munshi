// Direction-aware screen transitions (presentation only). Server-safe: no window access at import.
import { flushSync } from 'react-dom'
import type { ScreenState, StateEvent } from '../state/reducer'

export type Direction = 'forward' | 'back' | 'fade'

const JOURNEY: readonly ScreenState[] = [
  'landing', 'dashboard', 'listening', 'suggesting', 'choosingForm', 'checklist', 'questions', 'filling',
  'describing', 'preview', 'printed', 'nextSteps', 'complaint',
]

/** Pure: which way a screen change should move. */
export function transitionDirection(from: ScreenState, to: ScreenState, eventType?: StateEvent['type']): Direction {
  if (eventType === 'BACK_TO_DASHBOARD' || eventType === 'BACK_TO_FILLING') return 'back'
  if (eventType === 'SET_LANG' || eventType === 'NEW_SESSION' || eventType === 'RESET_SESSION') return 'fade'
  const a = JOURNEY.indexOf(from)
  const b = JOURNEY.indexOf(to)
  if (a < 0 || b < 0 || a === b) return 'fade' // landing/language/setup/error
  return b > a ? 'forward' : 'back'
}

function dialogOpen(): boolean {
  return !!document.querySelector('dialog[open], [role="dialog"], [aria-modal="true"]')
}

/** Move focus to the new screen's heading, unless the user is in a dialog or a field. */
function focusHeading() {
  const a = document.activeElement
  if (dialogOpen()) return
  if (a && a !== document.body && a.isConnected) return
  const h1 = Array.from(document.querySelectorAll<HTMLElement>('h1[tabindex="-1"]')).find((h) => h.offsetParent !== null)
  h1?.focus({ preventScroll: true })
}

export function runTransition(update: () => void, direction: Direction): void {
  const root = document.documentElement
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced || typeof document.startViewTransition !== 'function') {
    update()
    requestAnimationFrame(focusHeading)
    return
  }
  root.dataset.vt = direction // CSS turns off the mount animation while the snapshot animation runs
  const vt = document.startViewTransition(() => {
    flushSync(update)
  })
  const done = () => {
    delete root.dataset.vt
    focusHeading()
  }
  vt.finished.then(done, done)
}
