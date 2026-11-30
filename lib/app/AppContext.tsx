'use client'
/*
 * App shell context. Stable API for every screen:
 *
 *   const { state, dispatch, settings, updateSettings, health, t, lang, hydrated } = useApp()
 *
 *   state           AppState from lib/state/reducer.ts (screen, profile, session, offline, ...)
 *   dispatch        (event: StateEvent) => void; SET_LANG/SET_PROFILE/SET_MODE are persisted here,
 *                   state.session is auto-saved to IndexedDB whenever it changes.
 *   settings        AppSettings (uiLang, formLang, writer, voiceOn, textSize), live copy
 *   updateSettings  (patch: Partial<AppSettings>) => void; updates state and IndexedDB
 *   health          Health from useHealth() (llm, llmProvider, wisprApi, ...)
 *   t               (key: StringKey, params?) => string in the current UI language
 *   lang            current UI Locales ('en' until one is chosen)
 *   hydrated        true once stored settings were read (avoid flashing the picker)
 *   getState        () => AppState including events still queued behind a view transition
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { runTransition, transitionDirection } from './transition'
import { initialState, reducer, type AppState, type StateEvent } from '../state/reducer'
import { DEFAULT_SETTINGS, loadSettings, purgeExpired, saveSession, saveSettings, type AppSettings } from '../session/store'
import { getStrings, t as translate, UI_LANGS, type Locales, type StringKey } from '../i18n'
import { useHealth, type Health } from '../hooks/useHealth'
import { hydrationEvents } from './hydrate'

export interface AppContextValue {
  state: AppState
  dispatch: (event: StateEvent) => void
  settings: AppSettings
  updateSettings: (patch: Partial<AppSettings>) => void
  health: Health
  t: (key: StringKey, params?: Record<string, string | number>) => string
  lang: Locales
  hydrated: boolean
  getState: () => AppState
}

const AppContext = createContext<AppContextValue | null>(null)

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>')
  return ctx
}

function isLocale(code: string | null): code is Locales {
  return UI_LANGS.some((l) => l.code === code)
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, rawDispatch] = useReducer(reducer, undefined, initialState)
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [hydrated, setHydrated] = useState(false)
  const health = useHealth()

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((s) => ({ ...s, ...patch }))
    void saveSettings(patch)
  }, [])

  // Mirror of the reducer state (advanced per event) so a screen change is known before React renders.
  const latest = useRef(state)
  // Events held while a view transition waits to snapshot, so order is preserved.
  const queued = useRef<StateEvent[] | null>(null)
  if (!queued.current) latest.current = state

  const dispatch = useCallback(
    (event: StateEvent) => {
      const before = latest.current
      const after = reducer(before, event)
      latest.current = after
      if (queued.current) queued.current.push(event)
      else if (after.screen !== before.screen) {
        const q = (queued.current = [event])
        runTransition(
          () => {
            queued.current = null
            q.forEach(rawDispatch)
          },
          transitionDirection(before.screen, after.screen, event.type),
        )
      } else rawDispatch(event)
      if (event.type === 'SET_LANG' && isLocale(event.uiLang)) updateSettings({ uiLang: event.uiLang })
      if (event.type === 'SET_MODE') updateSettings({ mode: event.mode })
      // An empty profile (setup skipped) is not stored, so setup shows again next launch.
      if (event.type === 'SET_PROFILE' && Object.values(event.profile).some((v) => v.trim() !== '')) {
        updateSettings({ writer: event.profile })
      }
    },
    [updateSettings],
  )

  const getState = useCallback(() => latest.current, [])

  // Restore a returning user once.
  useEffect(() => {
    let cancelled = false
    void purgeExpired() // FR-35: drop sessions older than 24 h on every launch
    loadSettings()
      .catch(() => DEFAULT_SETTINGS)
      .then((s) => {
        if (cancelled) return
        setSettings(s)
        for (const e of hydrationEvents(s)) rawDispatch(e)
      })
      .finally(() => {
        if (!cancelled) setHydrated(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Online/offline banner (ER-10).
  useEffect(() => {
    const off = () => rawDispatch({ type: 'OFFLINE' })
    const on = () => rawDispatch({ type: 'ONLINE' })
    if (!navigator.onLine) off()
    window.addEventListener('offline', off)
    window.addEventListener('online', on)
    return () => {
      window.removeEventListener('offline', off)
      window.removeEventListener('online', on)
    }
  }, [])

  // Session persistence (24 h expiry is handled by listSessions).
  useEffect(() => {
    if (state.session && state.session.id) void saveSession(state.session)
  }, [state.session])

  const lang: Locales = isLocale(state.uiLang) ? state.uiLang : 'en'

  // FR-2: html lang/dir follow the UI language; text size drives root font-size.
  useEffect(() => {
    const dir = UI_LANGS.find((l) => l.code === lang)?.dir ?? 'ltr'
    const root = document.documentElement
    root.lang = lang
    root.dir = dir
    root.dataset.text = settings.textSize
  }, [lang, settings.textSize])

  const value = useMemo<AppContextValue>(() => {
    const strings = getStrings(lang)
    return {
      state,
      dispatch,
      settings,
      updateSettings,
      health,
      lang,
      hydrated,
      getState,
      t: (key, params) => translate(strings, key, params),
    }
  }, [state, dispatch, settings, updateSettings, health, lang, hydrated, getState])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
