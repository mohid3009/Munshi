'use client'
// The app shell for every app URL (/, /language, /setup, /dashboard, /complaints/...).
// One reducer drives the screens; useRouteSync mirrors them in the URL (ADR-018).
// The landing renders on the server at '/', so its markup and FAQ JSON-LD are in the
// first HTML; every other screen waits until settings are read and the URL is resolved.

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useApp } from '@/lib/app/AppContext'
import { useRouteSync } from '@/lib/app/useRouteSync'
import type { ScreenState } from '@/lib/state/reducer'
import '../../transitions.css'
import { Header } from './Header'
import { AppBackdrop, type BackdropVariant } from './AppBackdrop'
import { OfflineBanner } from './OfflineBanner'
import { SettingsSheet } from './SettingsSheet'
import { ServiceWorkerCleanup } from './ServiceWorkerCleanup'
import { LanguagePicker } from '../screens/LanguagePicker'
import { Landing } from '../screens/Landing'
import { Setup } from '../screens/Setup'
import { Workspace } from '../screens/Workspace'
import { Preview } from '../screens/Preview'
import { Dashboard } from '../screens/Dashboard'
import { ComplaintDetail } from '../screens/ComplaintDetail'
import { Checklist } from '../screens/Checklist'
import { Questions } from '../screens/Questions'
import { NextSteps } from '../screens/NextSteps'

const WORKSPACE_SCREENS: ReadonlySet<ScreenState> = new Set(['listening', 'suggesting', 'choosingForm', 'filling', 'describing', 'error'])
const BACKDROP: Partial<Record<ScreenState, BackdropVariant>> = {
  language: 'welcome',
  setup: 'welcome',
  dashboard: 'home',
  listening: 'work',
  suggesting: 'work',
  choosingForm: 'work',
  filling: 'work',
  describing: 'work',
  error: 'work',
  questions: 'welcome',
  preview: 'work',
  printed: 'work',
  complaint: 'read',
  checklist: 'read',
  nextSteps: 'read',
}
const PREVIEW_SCREENS: ReadonlySet<ScreenState> = new Set(['preview', 'printed'])
/** The Workspace stays mounted (hidden) on these, so its chat and form state survive (ADR-019). */
const KEEP_WORKSPACE: ReadonlySet<ScreenState> = new Set(['checklist', 'questions', 'preview', 'printed'])

export function AppShell() {
  const { state, dispatch, hydrated, t } = useApp()
  const routed = useRouteSync()
  const pathname = usePathname()
  const ready = hydrated && routed
  const [panel, setPanel] = useState<'settings' | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  // Bumped when a different session starts, so its chat starts empty. The Workspace stays
  // mounted (hidden) while Preview shows, so Back returns to the same conversation.
  const [chatGen, setChatGen] = useState(0)
  const prevScreen = useRef(state.screen)
  const prevId = useRef(state.session?.id)
  useEffect(() => {
    // A new chat starts after printing, whenever a complaint is opened from the dashboard,
    // and when Back/Forward swaps one complaint for another under a mounted Workspace.
    const id = state.session?.id
    if (
      (prevScreen.current === 'printed' && state.screen === 'listening') ||
      (prevScreen.current === 'dashboard' && state.screen !== 'dashboard') ||
      (!!prevId.current && !!id && prevId.current !== id)
    ) {
      setChatGen((g) => g + 1)
    }
    prevScreen.current = state.screen
    prevId.current = id
  }, [state.screen, state.session?.id])
  const inPreview = PREVIEW_SCREENS.has(state.screen)
  const keepWorkspace = KEEP_WORKSPACE.has(state.screen)
  const inWorkspace = WORKSPACE_SCREENS.has(state.screen)
  const chromeless =
    state.screen === 'landing' || state.screen === 'language' || state.screen === 'setup'
  const inApp = !chromeless
  // Server-rendered at '/'; elsewhere only once the URL is resolved.
  const showLanding = state.screen === 'landing' && (pathname === '/' || ready)
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main-content" className="skip-link">
        {t('app.skipToContent')}
      </a>
      {state.screen === 'landing' ? null : <AppBackdrop variant={BACKDROP[state.screen] ?? 'welcome'} />}
      {chromeless ? null : (
        <Header
          onHome={inApp ? () => dispatch({ type: 'GO_LANDING' }) : undefined}
          onDashboard={inApp ? () => dispatch({ type: 'BACK_TO_DASHBOARD' }) : undefined}
          onSettings={inApp ? () => setPanel('settings') : undefined}
          current={state.screen === 'dashboard'}
        />
      )}
      <OfflineBanner />
      {showLanding ? (
        <div key="landing" className="animate-screen-in flex flex-1 flex-col">
          <Landing />
        </div>
      ) : null}
      {ready && state.screen === 'language' ? (
        <div key="language" className="animate-screen-in flex flex-1 flex-col">
          <LanguagePicker />
        </div>
      ) : null}
      {ready && state.screen === 'setup' ? (
        <div key="setup" className="animate-screen-in flex flex-1 flex-col">
          <Setup />
        </div>
      ) : null}
      {ready && state.screen === 'dashboard' ? (
        <div key={`dashboard-${refreshKey}`} className="animate-screen-in flex flex-1 flex-col">
          <Dashboard />
        </div>
      ) : null}
      {ready && state.screen === 'complaint' ? (
        <div key="complaint" className="animate-screen-in flex flex-1 flex-col">
          <ComplaintDetail />
        </div>
      ) : null}
      {ready && state.screen === 'checklist' ? (
        <div key="checklist" className="animate-screen-in flex flex-1 flex-col">
          <Checklist />
        </div>
      ) : null}
      {ready && state.screen === 'questions' ? (
        <div key="questions" className="animate-screen-in flex flex-1 flex-col">
          <Questions />
        </div>
      ) : null}
      {ready && state.screen === 'nextSteps' ? (
        <div key="nextSteps" className="animate-screen-in flex flex-1 flex-col">
          <NextSteps />
        </div>
      ) : null}
      {ready && (inWorkspace || keepWorkspace) ? (
        <div key={`workspace-${chatGen}`} className={keepWorkspace ? 'hidden' : 'animate-screen-in flex flex-1 flex-col'}>
          <Workspace />
        </div>
      ) : null}
      {ready && inPreview ? (
        <div key="preview" className="animate-screen-in flex flex-1 flex-col">
          <Preview />
        </div>
      ) : null}
      <SettingsSheet
        open={panel === 'settings'}
        onClose={() => setPanel(null)}
        onSessionsCleared={() => {
          // RESET_SESSION clears the open session where the reducer allows it, then home.
          dispatch({ type: 'RESET_SESSION' })
          dispatch({ type: 'BACK_TO_DASHBOARD' })
          setChatGen((g) => g + 1)
          setRefreshKey((n) => n + 1)
        }}
      />
      <ServiceWorkerCleanup />
    </div>
  )
}
