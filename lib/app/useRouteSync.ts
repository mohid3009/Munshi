'use client'
// URL ⇄ reducer sync (ADR-018). The reducer stays the single source of truth:
//   outbound  a screen change (from any event) writes the mirrored path: push for a new
//             screen, replace for setup completion and for corrections, history.back()
//             when the previous entry already is that path (no dead entries);
//   inbound   load, refresh, deep link and popstate ask the reducer to move with NAVIGATE
//             (or START / NEW_COMPLAINT, unchanged; GO_LANDING whenever '/' is reached after
//             setup: a load, a refresh, Back/Forward or Home); an illegal move is a no-op and the
//             URL is corrected with replace, never pushed, so the two cannot loop.
// Complaint ids are resolved here from IndexedDB; the server never sees them.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useApp } from './AppContext'
import { reducer, type StateEvent } from '../state/reducer'
import { getComplaint, makeSessionId } from '../session/store'
import { PRE_APP_VIEWS, SITE_TITLE, VIEW_TARGET, pathToTarget, screenToPath, targetToPath, viewOf, type View } from './routes'

const KEY = 'munshi'

/** Our part of history.state: the entry's position (for direction) and session id. */
interface Entry {
  idx: number
  sid?: string
}

function entryOf(state: unknown): Entry | null {
  const e = (state as Record<string, unknown> | null)?.[KEY] as Entry | undefined
  return e && typeof e.idx === 'number' ? e : null
}

const PRE_APP_SCREENS = new Set(['landing', 'language', 'setup'])

/**
 * The entry's real position in session history (Navigation API), which survives Next's
 * hard navigations and other documents; our own counter in history.state is the fallback.
 */
function position(fallback: number | undefined): number | undefined {
  const nav = (window as { navigation?: { currentEntry?: { index: number } | null } }).navigation
  const i = nav?.currentEntry?.index
  return typeof i === 'number' && i >= 0 ? i : fallback
}

export function useRouteSync(): boolean {
  const { state, dispatch, hydrated, getState, t } = useApp()
  const [routed, setRouted] = useState(false)
  const idx = useRef(0)
  const paths = useRef(new Map<number, string>())
  /** A deep link that waits for setup to finish. */
  const pending = useRef<string | null>(null)
  const token = useRef(0)
  /** Set while an inbound move is applied, so its URL is replaced, never pushed. */
  const inbound = useRef(false)
  const lastPath = useRef<string | null>(null)
  const prevScreen = useRef(state.screen)

  const write = useCallback((mode: 'push' | 'replace', path: string, sid?: string) => {
    if (mode === 'push') {
      idx.current += 1
      for (const k of paths.current.keys()) if (k >= idx.current) paths.current.delete(k)
    }
    paths.current.set(idx.current, path)
    // No __NA key here: Next's patched history methods copy its own state and sync usePathname.
    const data = { [KEY]: { idx: idx.current, ...(sid ? { sid } : {}) } }
    const url = path + window.location.search // keeps ?demo=1 as the single URL did
    if (mode === 'push') window.history.pushState(data, '', url)
    else window.history.replaceState(data, '', url)
    const real = position(undefined)
    if (real !== undefined && real !== idx.current) {
      paths.current.delete(idx.current)
      idx.current = real
      paths.current.set(real, path)
    }
  }, [])

  /** Dispatch only when the reducer accepts the event; report whether it did. */
  const move = useCallback(
    (event: StateEvent): boolean => {
      const before = getState()
      if (reducer(before, event) === before) return false
      inbound.current = true
      dispatch(event)
      return true
    },
    [dispatch, getState],
  )

  const resolve = useCallback(
    async (path: string, how: 'load' | 'pop', dir: number): Promise<void> => {
      const my = ++token.current
      const st = getState()
      const sid = () => getState().session?.id || undefined
      const here = () => {
        const s = getState()
        return screenToPath(s.screen, s.session, s.errorFrom)
      }
      const replaceWith = (p: string) => {
        if (p !== window.location.pathname || entryOf(window.history.state)?.idx !== idx.current) write('replace', p, sid())
      }
      /** An entry the app cannot show now: pass over it in the direction of travel. */
      const skip = (p: string) => {
        const from = position(undefined)
        if (dir < 0) window.history.back()
        else window.history.forward()
        // At the end of history nothing moves: then correct this entry's URL in place.
        window.setTimeout(() => {
          if (my === token.current && window.location.pathname === path && position(undefined) === from) replaceWith(p)
        }, 400)
      }
      const target = pathToTarget(path)
      if (!target) return replaceWith(here())
      const canonical = targetToPath(target)
      if (canonical === here()) return replaceWith(canonical) // also drops a trailing slash

      if (PRE_APP_SCREENS.has(st.screen) && !st.landingInApp) {
        if (PRE_APP_VIEWS.has(target.view)) {
          // Before setup, '/' is the landing for everyone: nothing to redirect.
          if (how === 'load' && target.view === 'landing') return replaceWith(here())
          if (move({ type: 'NAVIGATE', target: VIEW_TARGET[target.view] })) return replaceWith(canonical)
        } else {
          pending.current = canonical // continue there once setup is done
        }
        if (st.screen === 'landing') move({ type: 'START' })
        return replaceWith(here())
      }

      // Set up: language and setup are behind the user. The landing is the front door: opening
      // or refreshing '/' (and Back/Forward onto an entry Home pushed) shows it, even for a
      // returning user. Their complaint stays open and saved; Start continues to the dashboard.
      if (target.view === 'landing' && move({ type: 'GO_LANDING' })) return replaceWith(canonical)
      if (PRE_APP_VIEWS.has(target.view)) return how === 'pop' && dir !== 0 ? skip(here()) : replaceWith(here())
      if (target.view === 'dashboard') {
        move({ type: 'NAVIGATE', target: 'dashboard' })
        return replaceWith(canonical)
      }
      if (target.view === 'new') {
        // Back/Forward onto the chat of the complaint still in memory resumes it.
        const entrySid = entryOf(window.history.state)?.sid
        if (how === 'pop' && st.session && entrySid === st.session.id && move({ type: 'NAVIGATE', target: 'listening', session: st.session })) return
        move({ type: 'NAVIGATE', target: 'dashboard' })
        move({ type: 'NEW_COMPLAINT', sessionId: makeSessionId(), createdAt: new Date().toISOString() })
        return replaceWith(here())
      }

      const id = target.id as string
      const session = st.session?.id === id ? st.session : await getComplaint(id)
      if (my !== token.current) return // a newer navigation won
      if (!session) {
        move({ type: 'NAVIGATE', target: 'dashboard' })
        return replaceWith(here())
      }
      if (move({ type: 'NAVIGATE', target: VIEW_TARGET[target.view], session })) return replaceWith(canonical)
      if (here() === canonical) return
      // The session cannot show that screen (e.g. next steps of a filed complaint): Back and
      // Forward pass over it; a load or link opens the detail page, which always can.
      if (how === 'pop' && dir !== 0) return skip(here())
      move({ type: 'NAVIGATE', target: 'complaint', session })
      replaceWith(here())
    },
    [getState, move, write],
  )

  // Inbound: first resolution once settings are read (load, refresh, deep link, remount).
  useEffect(() => {
    if (!hydrated || routed) return
    idx.current = position(entryOf(window.history.state)?.idx) ?? 0
    paths.current.set(idx.current, window.location.pathname)
    void resolve(window.location.pathname, 'load', 0).finally(() => {
      inbound.current = false
      setRouted(true)
    })
  }, [hydrated, routed, resolve])

  // Inbound: Back / Forward.
  useEffect(() => {
    if (!routed) return
    const onPop = (event: PopStateEvent) => {
      const at = position(entryOf(event.state)?.idx)
      let dir = 0 // unknown (an entry we did not write): correct the URL, never skip
      if (at !== undefined) {
        dir = Math.sign(at - idx.current)
        idx.current = at
        paths.current.set(at, window.location.pathname)
      }
      void resolve(window.location.pathname, 'pop', dir)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [routed, resolve])

  // Outbound: mirror the screen.
  const path = screenToPath(state.screen, state.session, state.errorFrom)
  const sid = state.session?.id || undefined
  useEffect(() => {
    const from = prevScreen.current
    prevScreen.current = state.screen
    if (!routed) return
    const wasInbound = inbound.current
    inbound.current = false
    if (path !== window.location.pathname) {
      if (wasInbound || (from === 'setup' && state.screen === 'dashboard')) write('replace', path, sid)
      else if (paths.current.get(idx.current - 1) === path) window.history.back() // popstate resolves to a no-op
      else write('push', path, sid)
    } else if (entryOf(window.history.state)?.idx !== idx.current || entryOf(window.history.state)?.sid !== sid) {
      write('replace', path, sid) // stamp the entry with its session (same URL)
    }
    if (from === 'setup' && state.screen === 'dashboard' && pending.current) {
      const next = pending.current
      pending.current = null
      write('replace', next, sid)
      void resolve(next, 'load', 0)
    }
    // A new page starts at the top (forward, Back and Forward alike; the chat's own scroll is untouched).
    if (lastPath.current !== null && lastPath.current !== path) window.scrollTo(0, 0)
    lastPath.current = path
  }, [routed, path, sid, state.screen, write, resolve])

  // Document title per route, in the UI language.
  const view = viewOf(state.screen, state.errorFrom)
  const title = routed || view === 'landing' ? pageTitle(view, t) : null
  useEffect(() => {
    if (!title) return
    document.title = title
    // Next may re-render the page's own <title> right after a URL write; apply ours after it.
    const frame = requestAnimationFrame(() => {
      document.title = title
    })
    return () => cancelAnimationFrame(frame)
  }, [title])

  return routed
}

function pageTitle(view: View, t: ReturnType<typeof useApp>['t']): string {
  const name = (() => {
    switch (view) {
      case 'landing':
        return null
      case 'language':
        return t('routes.language')
      case 'setup':
        return t('routes.setup')
      case 'dashboard':
        return t('routes.dashboard')
      case 'new':
        return t('routes.new')
      case 'complaint':
        return t('routes.complaint')
      case 'checklist':
        return t('routes.checklist')
      case 'questions':
        return t('routes.questions')
      case 'form':
        return t('routes.form')
      case 'preview':
        return t('routes.preview')
      case 'nextSteps':
        return t('routes.nextSteps')
    }
  })()
  return name ? `${name} | Munshi` : SITE_TITLE
}
