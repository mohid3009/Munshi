'use client'
// Dev-only harness for the complaint flow (suggest -> checklist -> fill -> preview -> next steps),
// used before the dashboard entry point is wired. Unlinked. Open /dev/flow.
import { useApp } from '@/lib/app/AppContext'
import { COMPLAINT_ROUTES } from '@/lib/complaints'
import { Button } from '../../components/ui/Button'
import { Checklist } from '../../components/screens/Checklist'
import { NextSteps } from '../../components/screens/NextSteps'
import { Preview } from '../../components/screens/Preview'
import { Workspace } from '../../components/screens/Workspace'

export default function FlowHarness() {
  const { state, dispatch, updateSettings } = useApp()
  const start = (mode: 'citizen' | 'writer') => {
    dispatch({ type: 'SET_MODE', mode })
    if (state.screen === 'language') dispatch({ type: 'SET_LANG', uiLang: 'en' })
    dispatch({ type: 'SET_MODE', mode })
    dispatch({ type: 'BACK_TO_DASHBOARD' })
    dispatch({
      type: 'NEW_COMPLAINT',
      sessionId: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      ...(mode === 'writer' ? { onBehalfOf: 'Kavitha Murugan' } : {}),
    })
  }
  const jump = (routeId: string) => {
    dispatch({ type: 'SUBMIT_STORY', story: 'Made-up test story: no electricity for three days.' })
    dispatch({ type: 'SUGGESTIONS_OK', suggestions: [], routes: [{ routeId, reason: 'test', confidence: 0.9 }] })
    dispatch({ type: 'ACCEPT_ROUTE', routeId })
  }
  const screen = state.screen
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="flex flex-wrap gap-2 border-b border-sand-300 p-3">
        <span data-testid="screen" className="self-center text-label font-semibold">{screen}</span>
        {(['hi', 'en', 'ta'] as const).map((l) => (
          <Button key={l} variant="secondary" onClick={() => dispatch({ type: 'SET_LANG', uiLang: l })}>{l}</Button>
        ))}
        <Button variant="secondary" onClick={() => updateSettings({ citizenProfile: { name: 'Test Citizen', mobile: '9000000000', district: 'Thiruvallur', address: '1 Test Street' } })}>profile</Button>
        <Button variant="secondary" onClick={() => start('citizen')}>start citizen</Button>
        <Button variant="secondary" onClick={() => start('writer')}>start writer</Button>
        <select aria-label="route" className="min-h-12 rounded-lg border border-stone-500 bg-paper px-2" onChange={(e) => e.target.value && jump(e.target.value)} defaultValue="">
          <option value="">jump to checklist...</option>
          {COMPLAINT_ROUTES.map((r) => (
            <option key={r.id} value={r.id}>{r.id}</option>
          ))}
        </select>
      </div>
      {screen === 'checklist' ? <Checklist /> : null}
      {screen === 'nextSteps' ? <NextSteps /> : null}
      {screen === 'preview' || screen === 'printed' ? <Preview /> : null}
      {['listening', 'suggesting', 'choosingForm', 'filling', 'describing', 'error'].includes(screen) ? <Workspace /> : null}
      {screen === 'complaint' ? <p className="p-4">complaint screen (other agent). referenceNo: {state.session?.referenceNo ?? '-'} status: {state.session?.trackStatus}</p> : null}
      {screen === 'dashboard' ? <p className="p-4">dashboard (other agent)</p> : null}
    </div>
  )
}
