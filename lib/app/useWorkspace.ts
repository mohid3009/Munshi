'use client'
// Orchestration for the chat-style Workspace: the writer types what the villager
// said, Munshi suggests a form, fills it live and takes corrections (PRD 6, 8).
// The reducer owns every transition; this hook only dispatches the events its
// table allows. No voice: the box is a plain text box (dictation apps still work).
import { printConfirmText } from './workspaceLogic'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useApp } from './AppContext'
import { screenToPath } from './routes'
import { parseCommand, type CommandIntent } from '../commands/parser'
import { fieldLabel, formFields, getForm, type FormField } from '../ai/forms'
import { SAMPLE_STORY_TN } from '../ai/fixtures'
import type { FillResponse, RouteSuggestion, SuggestResponse, SuggestSource } from '../ai/schemas'
import { FALLBACK_FORM_ID, FALLBACK_ROUTE_ID, getRoute } from '../complaints'
import type { FieldValue } from '../checks/merge'
import { check as lengthCheck } from '../checks/lengths'
import { toDigits } from '../checks/numbers'
import type { ScreenState } from '../state/reducer'
import {
  applyPrefill,
  changedKeys,
  confirmableKeys,
  letterPrefill,
  lengthSafeKeys,
  longtextField,
  quickReplies,
  splitChanges,
  unresolvedRequired,
  type QuickReply,
  type StepKey,
} from './workspaceLogic'

/** ER-11: no answer within 8 s is an error. */
export const TIMEOUT_MS = 8000

export interface ChatMessage {
  id: number
  who: 'writer' | 'munshi'
  text: string
  /** A running or finished request: ticks as each call finishes. */
  steps?: { keys: StepKey[]; done: number }
  /** Route choices offered in this message (best first). */
  routes?: RouteSuggestion[]
  /** Who ranked them: the AI model or the keyword matcher. */
  source?: SuggestSource
}
/** Kept for the retired ReplyHistory component. */
export type HistoryItem = Pick<ChatMessage, 'id' | 'who' | 'text'>

type CallResult<T> = { ok: true; data: T } | { ok: false; error: string } | null // null = stale

/** The sample is on for this browser tab; the Workspace remounts after the checklist and must not forget it. */
let sampleSticky = false

/** Whether the sample's recorded replies are on (Try the sample, or ?demo=1). */
export function sampleOn(): boolean {
  return sampleSticky || new URLSearchParams(window.location.search).get('demo') === '1'
}

const ACTIVE: ScreenState[] = ['listening', 'choosingForm', 'filling', 'describing']

export function useWorkspace() {
  const app = useApp()
  const { state, dispatch, health, t, lang } = app

  const [text, setText] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [announce, setAnnounce] = useState({ id: 0, text: '' })
  const [busy, setBusy] = useState(false)
  const [demo, setDemoState] = useState(sampleSticky)
  const [pending, setPending] = useState<string[]>([])
  const [nextAsk, setNextAsk] = useState<string | null>(null)
  const [warnings, setWarnings] = useState<string[]>([])
  const [newKeys, setNewKeys] = useState<string[]>([])
  const [undoDepth, setUndoDepth] = useState(0)
  const [printAsk, setPrintAsk] = useState<string[] | null>(null)

  const inputRef = useRef<HTMLTextAreaElement>(null)
  const textRef = useRef('')
  const demoRef = useRef(sampleSticky)
  const reqRef = useRef<{ id: string; ctrl: AbortController } | null>(null)
  const idRef = useRef(0)
  const undoRef = useRef<Array<Record<string, FieldValue>>>([])
  const retryFill = useRef<string | null>(null)
  const autoFilled = useRef('')
  const prevScreen = useRef<ScreenState>(state.screen)
  const stateRef = useRef(state)
  stateRef.current = state
  const appRef = useRef(app)
  appRef.current = app

  const screen: ScreenState = state.screen === 'error' ? (state.errorFrom ?? 'listening') : state.screen
  const session = state.session
  const form = session?.formId ? getForm(session.formId) : undefined
  const formLang = app.settings.formLang

  const setBoth = useCallback((next: string) => {
    textRef.current = next
    setText(next)
  }, [])

  const focusStory = useCallback((force = false) => {
    requestAnimationFrame(() => {
      // Never pull focus out of a dialog or an inline field editor.
      if (document.querySelector('[role="dialog"]')) return
      const active = document.activeElement
      if (active instanceof HTMLElement) {
        if (active.closest('[data-field-edit]')) return
        // After a reply, leave focus on a control the user is using.
        if (!force && active !== document.body && active !== inputRef.current) return
      }
      inputRef.current?.focus()
    })
  }, [])

  // ---- conversation -------------------------------------------------------------
  const addMessage = useCallback((m: Omit<ChatMessage, 'id'>): number => {
    const id = (idRef.current += 1)
    setMessages((list) => [...list.slice(-40), { ...m, id }])
    return id
  }, [])
  const patchMessage = useCallback((id: number, patch: Partial<ChatMessage>) => {
    setMessages((list) => list.map((m) => (m.id === id ? { ...m, ...patch } : m)))
  }, [])
  const dropMessage = useCallback((id: number) => setMessages((list) => list.filter((m) => m.id !== id)), [])

  /** A new assistant message; the sr-only live region announces it even when the text repeats. */
  const say = useCallback(
    (message: string, extra?: Partial<ChatMessage>) => {
      addMessage({ who: 'munshi', text: message, ...extra })
      setAnnounce((a) => ({ id: a.id + 1, text: message }))
      focusStory()
    },
    [addMessage, focusStory],
  )

  /** Fill in a running message once its call has finished. */
  const finish = useCallback(
    (id: number, message: string, extra?: Partial<ChatMessage>) => {
      patchMessage(id, { text: message, ...extra })
      setAnnounce((a) => ({ id: a.id + 1, text: message }))
      focusStory()
    },
    [patchMessage, focusStory],
  )

  const addWriter = useCallback(
    (message: string) => {
      setNewKeys([]) // the "New" markers clear on the next message
      addMessage({ who: 'writer', text: message })
    },
    [addMessage],
  )

  const pushUndo = useCallback((values: Record<string, FieldValue>) => {
    undoRef.current.push(values)
    setUndoDepth(undoRef.current.length)
  }, [])

  // ---- network (FR-9, ER-11) ------------------------------------------------
  const abortCurrent = useCallback(() => {
    const current = reqRef.current
    reqRef.current = null
    current?.ctrl.abort()
  }, [])

  const call = useCallback(
    async <T,>(url: string, body: unknown): Promise<CallResult<T>> => {
      abortCurrent()
      const id = crypto.randomUUID()
      const ctrl = new AbortController()
      reqRef.current = { id, ctrl }
      const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
          signal: ctrl.signal,
        })
        const json: unknown = await res.json().catch(() => null)
        if (reqRef.current?.id !== id) return null // late response: ignored
        if (!res.ok) {
          const code = (json as { error?: unknown } | null)?.error
          return { ok: false, error: typeof code === 'string' ? code : 'upstream' }
        }
        return { ok: true, data: json as T }
      } catch {
        if (reqRef.current?.id !== id) return null
        return { ok: false, error: 'timeout' }
      } finally {
        clearTimeout(timer)
        if (reqRef.current?.id === id) reqRef.current = null
      }
    },
    [abortCurrent],
  )

  const fail = useCallback(
    (error: string, workId: number) => {
      setBusy(false)
      dropMessage(workId)
      // The text box is left exactly as it was (ER-11).
      dispatch({ type: 'API_ERROR', message: error })
    },
    [dispatch, dropMessage],
  )

  const clearIfSent = useCallback(
    (sent: string) => {
      if (textRef.current.trim() === sent) setBoth('')
    },
    [setBoth],
  )

  // ---- suggest ------------------------------------------------------------------
  const runSuggest = useCallback(
    async (story: string) => {
      setBusy(true)
      const workId = addMessage({ who: 'munshi', text: '', steps: { keys: ['understand', 'choose'], done: 0 } })
      const r = await call<SuggestResponse>('/api/suggest', { text: story, uiLang: lang, demo: demoRef.current })
      if (r === null) return dropMessage(workId)
      if (!r.ok) return fail(r.error, workId)
      setBusy(false)
      // Only routes in the catalogue; the server already drops unknown ids, this keeps the client honest too.
      const routes = (r.data.routes ?? []).filter((x) => getRoute(x.routeId))
      const writer = stateRef.current.mode === 'writer'
      if (routes.length === 0) {
        // FR-13: too little to go on. Ask for more, guess nothing.
        dispatch({ type: 'SUGGESTIONS_FAIL' })
        return finish(workId, t(writer ? 'workspace.sayMoreWriter' : 'workspace.sayMoreCitizen'), {
          steps: { keys: ['understand', 'choose'], done: 1 },
        })
      }
      const known = (r.data.suggestions ?? []).filter((s) => getForm(s.formId))
      dispatch({ type: 'SUGGESTIONS_OK', suggestions: known, routes })
      finish(workId, t(writer ? 'workspace.routesSayWriter' : 'workspace.routesSayCitizen'), {
        steps: { keys: ['understand', 'choose'], done: 2 },
        routes,
        source: r.data.source,
      })
      clearIfSent(story)
    },
    [call, lang, fail, dispatch, finish, addMessage, dropMessage, t, clearIfSent],
  )

  // ---- fill -----------------------------------------------------------------------
  const runFill = useCallback(
    async (sendText: string) => {
      const s = stateRef.current.session
      if (!s?.formId) return
      retryFill.current = sendText
      setBusy(true)
      const prev = s.values
      const keys: StepKey[] = Object.keys(prev).length === 0 ? ['fill', 'describe'] : ['fill']
      const workId = addMessage({ who: 'munshi', text: '', steps: { keys, done: 0 } })
      const r = await call<FillResponse>('/api/fill', {
        text: sendText,
        formId: s.formId,
        values: prev,
        uiLang: lang,
        formLang,
        demo: demoRef.current,
      })
      if (r === null) return dropMessage(workId)
      if (stateRef.current.screen !== 'filling') {
        setBusy(false) // left the screen: drop the answer
        return dropMessage(workId)
      }
      if (!r.ok) return fail(r.error, workId)
      retryFill.current = null
      setBusy(false)
      const { nextAsk: ask, say: spoken, warnings: warn } = r.data
      const chosen = getForm(s.formId)
      const fields = chosen ? formFields(chosen) : []
      // The letter's addressee and applicant come from route data and Settings: only on the
      // first fill, only where the story left a gap, and always "check this" (never ok).
      let values = r.data.values
      let prefilled: string[] = []
      const route = s.routeId ? getRoute(s.routeId) : undefined
      if (s.formId === FALLBACK_FORM_ID && route && Object.keys(prev).length === 0) {
        const mode = stateRef.current.mode
        const profile = mode === 'writer' ? {} : appRef.current.settings.citizenProfile
        const filled = applyPrefill(values, letterPrefill({ route, formLang, mode, profile, onBehalfOf: s.onBehalfOf, fields }))
        values = filled.values
        prefilled = filled.keys
      }
      const changed = changedKeys(prev, values)
      const heardChanged = changed.filter((k) => !prefilled.includes(k))
      if (changed.length > 0) pushUndo(prev)
      dispatch({ type: 'FILL_OK', values, formId: s.formId })
      setPending(confirmableKeys(heardChanged, values, warn))
      setNextAsk(ask)
      setWarnings(warn ?? [])
      setNewKeys(changed)

      // First-person summary built in code from the stored values (never invented).
      const label = (key: string) => {
        const f = fields.find((x) => x.key === key)
        return f ? fieldLabel(f, formLang) : key
      }
      let message: string
      if (heardChanged.length === 0) {
        message = spoken // ER-6: what was heard, nothing guessed
      } else {
        // The long description stays in the form panel; the chat names only the short fields.
        const short = heardChanged.filter((k) => fields.find((x) => x.key === k)?.type !== 'longtext')
        const { added, replaced } = splitChanges(short, values)
        const parts: string[] = []
        if (added.length > 0) {
          parts.push(t('workspace.filledSay', { list: added.map((k) => `${label(k)}: ${values[k].value}`).join(', ') }))
        }
        if (replaced.length > 0) {
          parts.push(
            t('workspace.changedSay', {
              list: replaced.map((k) => t('workspace.changedItem', { label: label(k), value: values[k].value, previous: values[k].previous ?? '' })).join(', '),
            }),
          )
        }
        parts.push(t('workspace.anythingWrong'))
        for (const w of (warn ?? []).filter((x) => x.startsWith('length:'))) {
          const [, key, counts] = w.split(':')
          const [got, want] = (counts ?? '').split('/').map(Number)
          if (key && Number.isFinite(got) && Number.isFinite(want)) parts.push(t('readback.lengthError', { label: label(key), got, want }))
        }
        parts.push(ask ? t('readback.askMissing', { label: label(ask) }) : t('readback.printReady'))
        message = parts.join(' ')
      }
      if (prefilled.length > 0) message = `${message} ${t('workspace.prefillSay')}`
      finish(workId, message, { steps: { keys, done: keys.length } })
      clearIfSent(sendText)
    },
    [call, lang, formLang, fail, dispatch, finish, addMessage, dropMessage, pushUndo, t, clearIfSent],
  )

  // Enter suggesting: ask. RETRY from an error re-enters it.
  useEffect(() => {
    if (state.screen === 'suggesting' && stateRef.current.session) {
      void runSuggest(stateRef.current.session.story)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.screen])

  // Enter filling: first fill from the story, or re-run a failed fill after RETRY.
  useEffect(() => {
    const was = prevScreen.current
    prevScreen.current = state.screen
    if (state.screen !== 'filling') return
    // From the questions: they already read the story once (ADR-019); never a second call.
    if (was === 'questions') return
    const s = stateRef.current.session
    if (!s?.formId) return
    if (retryFill.current !== null && was === 'error') {
      void runFill(retryFill.current)
      return
    }
    const key = `${s.id}:${s.formId}`
    if (Object.keys(s.values).length === 0 && autoFilled.current !== key && s.story.trim() !== '') {
      autoFilled.current = key
      setNextAsk(null)
      setPending([])
      setWarnings([])
      undoRef.current = []
      setUndoDepth(0)
      void runFill(s.story)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.screen])

  // ---- actions ----------------------------------------------------------------------
  /** A route was picked (button or "yes"): the reducer opens its checklist. */
  const acceptRoute = useCallback(
    (routeId: string) => {
      if (getRoute(routeId)) dispatch({ type: 'ACCEPT_ROUTE', routeId })
    },
    [dispatch],
  )
  /** "None of these": the general grievance letter, which any problem can fall back to. */
  const noneFit = useCallback(() => acceptRoute(FALLBACK_ROUTE_ID), [acceptRoute])

  const rejectForm = useCallback(() => {
    dispatch({ type: 'REJECT_FORM' })
    say(t('workspace.rejectReply'))
  }, [dispatch, say, t])

  const confirmField = useCallback(
    (key: string) => {
      // A wrong-length value can never become ok by a confirm (FR-18).
      const s = stateRef.current.session
      const f = s?.formId ? getForm(s.formId) : undefined
      if (!s || !f || lengthSafeKeys([key], s.values, f).length === 0) return
      dispatch({ type: 'CONFIRM', fieldKey: key })
      setPending((p) => p.filter((k) => k !== key))
    },
    [dispatch],
  )

  const saveField = useCallback(
    (field: FormField, raw: string) => {
      const s = stateRef.current.session
      let value = raw.trim()
      if (value === '' || !s || reqRef.current) return // a fill in flight would overwrite the edit
      if (field.type === 'digits') value = toDigits(value) ?? value
      pushUndo(s.values)
      dispatch({ type: 'CORRECTION', fieldKey: field.key, value })
      // An edited field is no longer awaiting a "yes" for its old value.
      setPending((p) => p.filter((k) => k !== field.key))
      const counted = lengthCheck(value, field)
      if (counted.ok) {
        dispatch({ type: 'CONFIRM', fieldKey: field.key })
        say(t('workspace.changedSay', { list: `${fieldLabel(field, formLang)}: ${value}` }))
      } else if (counted.want !== null) {
        say(t('readback.lengthError', { label: fieldLabel(field, formLang), got: counted.got, want: counted.want }))
      }
    },
    [dispatch, say, t, formLang, pushUndo],
  )

  const goDescribe = useCallback(() => {
    const s = stateRef.current.session
    const f = s?.formId ? getForm(s.formId) : undefined
    if (!s || !f) return
    abortCurrent()
    setBusy(false)
    const lt = longtextField(f)
    dispatch({ type: 'DESCRIBE_OK', description: (lt && s.values[lt.key]?.value) || '' })
    say(t('workspace.describeSay'))
  }, [dispatch, say, t, abortCurrent])

  const editDescription = useCallback(
    (value: string) => dispatch({ type: 'DESCRIBE_OK', description: value }),
    [dispatch],
  )

  const goPreview = useCallback(
    (force = false) => {
      const s = stateRef.current.session
      const f = s?.formId ? getForm(s.formId) : undefined
      if (!s || !f) return
      const empty = unresolvedRequired(f, s.values, true)
      if (empty.length > 0 && !force) {
        const labels = empty.map((field) => fieldLabel(field, formLang))
        setPrintAsk(labels)
        say(printConfirmText(t, labels))
        return
      }
      setPrintAsk(null)
      dispatch({ type: 'OPEN_PREVIEW' })
      say(t('readback.printReady'))
    },
    [dispatch, say, t, formLang],
  )

  const undo = useCallback(() => {
    const snapshot = undoRef.current.pop()
    setUndoDepth(undoRef.current.length)
    if (!snapshot) return say(t('workspace.undoNothing'))
    dispatch({ type: 'FILL_OK', values: snapshot })
    setPending([])
    setNextAsk(null)
    setWarnings([])
    setNewKeys([])
    say(t('workspace.undone'))
  }, [dispatch, say, t])

  // ---- commands (FR-10): local, before any AI call -------------------------------
  const runCommand = useCallback(
    (cmd: CommandIntent): void => {
      const now = stateRef.current.screen
      if (cmd === 'yes') {
        if (printAsk !== null) return goPreview(true)
        const top = stateRef.current.routes?.[0]
        if (now === 'choosingForm' && top) return acceptRoute(top.routeId)
        if (now === 'filling' && pending.length > 0) {
          const f = stateRef.current.session?.formId ? getForm(stateRef.current.session.formId) : undefined
          // Re-check lengths: a wrong-length value can never become ok by "yes".
          const safe = f ? lengthSafeKeys(pending, stateRef.current.session?.values ?? {}, f) : []
          for (const key of safe) dispatch({ type: 'CONFIRM', fieldKey: key })
          setPending([])
          const ask = f ? formFields(f).find((x) => x.key === nextAsk) : undefined
          return say(ask ? t('readback.askMissing', { label: fieldLabel(ask, formLang) }) : t('readback.printReady'))
        }
        if (now === 'describing') return goPreview()
      }
      if (cmd === 'no') {
        if (printAsk !== null) return setPrintAsk(null)
        if (now === 'choosingForm') return rejectForm()
        if (now === 'filling') {
          setPending([])
          return say(t('workspace.noReply'))
        }
      }
      if (cmd === 'print') {
        if (now === 'filling') return goDescribe()
        if (now === 'describing') return goPreview()
      }
      if (cmd === 'changeForm' && now === 'choosingForm') return rejectForm()
      if (cmd === 'undo' && now === 'filling') return undo()
      say(t('workspace.notNow'))
    },
    [printAsk, goPreview, acceptRoute, pending, dispatch, nextAsk, say, t, formLang, rejectForm, goDescribe, undo],
  )

  const submit = useCallback(
    (override?: string) => {
      const input = (override ?? textRef.current).trim()
      const now = stateRef.current.screen
      if (input === '' || now === 'suggesting' || reqRef.current) return // a request is running: keep the text
      if (!ACTIVE.includes(now)) return
      const cmd = parseCommand(input)
      if (typeof cmd === 'string') {
        addWriter(input)
        setBoth('')
        return runCommand(cmd)
      }
      if (stateRef.current.offline) return say(t('errors.offline')) // ER-10: text stays
      addWriter(input)
      if (now === 'listening') {
        dispatch({
          type: 'SUBMIT_STORY',
          story: input,
          sessionId: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        })
      } else if (now === 'filling') {
        void runFill(input)
      } else {
        say(t(now === 'choosingForm' ? 'workspace.chooseHint' : 'workspace.describeHint'))
      }
    },
    [runCommand, say, t, dispatch, runFill, addWriter, setBoth],
  )

  const trySample = useCallback(() => {
    demoRef.current = true
    sampleSticky = true
    setDemoState(true)
    const sample = SAMPLE_STORY_TN
    setBoth(sample)
    submit(sample)
  }, [t, setBoth, submit])

  /** Quick-reply chips call the same handlers as the typed commands, without touching the draft. */
  const quick = useCallback(
    (kind: QuickReply) => {
      if (kind === 'sample') return trySample()
      const label = { yes: 'chipRight', undo: 'chipUndo', preview: 'chipPreview' } as const
      addWriter(t(`workspace.${label[kind]}`))
      runCommand(kind === 'yes' ? 'yes' : kind === 'undo' ? 'undo' : 'print')
    },
    [trySample, addWriter, t, runCommand],
  )

  // ?demo=1 enables the sample's fixtures from the start.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('demo') === '1') {
      demoRef.current = true
      setDemoState(true)
    }
  }, [])

  // FR-7: the box is focused on entry and whenever the screen changes.
  useEffect(() => {
    focusStory(true)
  }, [state.screen, focusStory])

  useEffect(() => {
    if (screen !== 'filling' && screen !== 'describing') setPrintAsk(null)
  }, [screen])

  useEffect(
    () => () => {
      abortCurrent()
      autoFilled.current = ''
    },
    [abortCurrent],
  )

  // A new URL (Back/Forward to another page while this stays mounted): drop the running
  // request, so a late answer never lands on a different screen.
  const page = screenToPath(state.screen, session, state.errorFrom)
  const lastPage = useRef(page)
  useEffect(() => {
    if (lastPage.current === page) return
    lastPage.current = page
    if (reqRef.current) {
      abortCurrent()
      setBusy(false)
    }
  }, [page, abortCurrent])

  const retry = useCallback(() => dispatch({ type: 'RETRY' }), [dispatch])
  const retryWithSample = useCallback(() => {
    demoRef.current = true
    sampleSticky = true
    setDemoState(true)
    dispatch({ type: 'RETRY' })
  }, [dispatch])

  const keyMissing =
    state.screen === 'error' ? state.errorMessage === 'key_not_set' : health.loaded && !health.llm && !demo

  const isBusy = busy || state.screen === 'suggesting'
  const quickList = quickReplies({
    screen,
    busy: isBusy || state.screen === 'error',
    hasPending: pending.length > 0,
    canUndo: undoDepth > 0,
    // Also with no AI key: the sample chip is the keyless entry point (AGENTS rule 2).
    firstTurn: !messages.some((m) => m.who === 'writer'),
  })

  return {
    screen,
    isError: state.screen === 'error',
    errorKey: state.errorMessage === 'key_not_set' ? ('errors.aiKeyNotSet' as const) : ('errors.apiError' as const),
    keyMissing,
    form,
    values: session?.values ?? {},
    description: state.description ?? '',
    mode: state.mode,
    route: session?.routeId ? getRoute(session.routeId) : undefined,
    text,
    onTextChange: setBoth,
    submit: () => submit(),
    inputRef,
    messages,
    announce,
    busy: isBusy,
    demo,
    pending,
    nextAsk,
    warnings,
    newKeys,
    quickList,
    printAsk,
    setPrintAsk,
    quick,
    acceptRoute,
    noneFit,
    rejectForm,
    confirmField,
    saveField,
    goDescribe,
    goPreview,
    editDescription,
    trySample,
    retry,
    retryWithSample,
  }
}
