'use client'

import { useEffect, useRef, useState } from 'react'
import { useApp } from '@/lib/app/AppContext'
import type { ScreenState } from '@/lib/state/reducer'
import './transitions.css'
import { Header } from './components/shell/Header'
import { OfflineBanner } from './components/shell/OfflineBanner'
import { SettingsSheet } from './components/shell/SettingsSheet'
import { ServiceWorkerCleanup } from './components/shell/ServiceWorkerCleanup'
import { LanguagePicker } from './components/screens/LanguagePicker'
import { Landing } from './components/screens/Landing'
import { Setup } from './components/screens/Setup'
import { Workspace } from './components/screens/Workspace'
import { Preview } from './components/screens/Preview'
import { Dashboard } from './components/screens/Dashboard'
import { ComplaintDetail } from './components/screens/ComplaintDetail'
import { Checklist } from './components/screens/Checklist'
import { NextSteps } from './components/screens/NextSteps'

const WORKSPACE_SCREENS: ReadonlySet<ScreenState> = new Set(['listening', 'suggesting', 'choosingForm', 'filling', 'describing', 'error'])
const PREVIEW_SCREENS: ReadonlySet<ScreenState> = new Set(['preview', 'printed'])

export default function Home() {
  const { state, dispatch, hydrated, t } = useApp()
  const [panel, setPanel] = useState<'settings' | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  // Bumped when a different session starts, so its chat starts empty. The Workspace stays
  // mounted (hidden) while Preview shows, so Back returns to the same conversation.
  const [chatGen, setChatGen] = useState(0)
  const prevScreen = useRef(state.screen)
  useEffect(() => {
    // A new chat starts after printing, and whenever a complaint is opened from the dashboard.
    if ((prevScreen.current === 'printed' && state.screen === 'listening') || (prevScreen.current === 'dashboard' && state.screen !== 'dashboard')) {
      setChatGen((g) => g + 1)
    }
    prevScreen.current = state.screen
  }, [state.screen])
  const inPreview = PREVIEW_SCREENS.has(state.screen)
  const inWorkspace = WORKSPACE_SCREENS.has(state.screen)
  const chromeless =
    state.screen === 'landing' || state.screen === 'language' || state.screen === 'setup'
  const inApp = !chromeless
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main-content" className="skip-link">
        {t('app.skipToContent')}
      </a>
      {chromeless ? null : (
        <Header
          onDashboard={inApp ? () => dispatch({ type: 'BACK_TO_DASHBOARD' }) : undefined}
          onSettings={inApp ? () => setPanel('settings') : undefined}
          current={state.screen === 'dashboard'}
        />
      )}
      <OfflineBanner />
      {hydrated && state.screen === 'landing' ? (
        <div key="landing" className="animate-screen-in flex flex-1 flex-col">
          <Landing />
        </div>
      ) : null}
      {hydrated && state.screen === 'language' ? (
        <div key="language" className="animate-screen-in flex flex-1 flex-col">
          <LanguagePicker />
        </div>
      ) : null}
      {hydrated && state.screen === 'setup' ? (
        <div key="setup" className="animate-screen-in flex flex-1 flex-col">
          <Setup />
        </div>
      ) : null}
      {hydrated && state.screen === 'dashboard' ? (
        <div key={`dashboard-${refreshKey}`} className="animate-screen-in flex flex-1 flex-col">
          <Dashboard />
        </div>
      ) : null}
      {hydrated && state.screen === 'complaint' ? (
        <div key="complaint" className="animate-screen-in flex flex-1 flex-col">
          <ComplaintDetail />
        </div>
      ) : null}
      {hydrated && state.screen === 'checklist' ? (
        <div key="checklist" className="animate-screen-in flex flex-1 flex-col">
          <Checklist />
        </div>
      ) : null}
      {hydrated && state.screen === 'nextSteps' ? (
        <div key="nextSteps" className="animate-screen-in flex flex-1 flex-col">
          <NextSteps />
        </div>
      ) : null}
      {hydrated && (inWorkspace || inPreview) ? (
        <div key={`workspace-${chatGen}`} className={inPreview ? 'hidden' : 'animate-screen-in flex flex-1 flex-col'}>
          <Workspace />
        </div>
      ) : null}
      {hydrated && inPreview ? (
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
