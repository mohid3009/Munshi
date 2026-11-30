# Complaint model (for UI work)

A complaint is a `SessionRecord` (`lib/state/reducer.ts`) with optional tracking fields. Everything is local (IndexedDB). Nothing is fetched from portals; reference numbers and statuses are typed by the user.

## Types (`lib/state/reducer.ts`, `lib/complaints/model.ts`)
- `SessionRecord` adds: `routeId?`, `title?`, `referenceNo?`, `filedAt?`, `trackStatus?: ComplaintStatus`, `timeline?: TimelineEvent[]`, `checklist?: {details, documents}` (Record<key, boolean>), `followUpAt?`, `onBehalfOf?` (writer mode).
- `ComplaintStatus` = `draft | filed | in_progress | resolved | escalated | closed`.
- `TimelineEvent` = `{id, at, kind: created|status|note|filed|escalated|followup, text?, status?}`; ids `e1, e2, ...`.
- `AppState` adds `mode: 'citizen'|'writer'` and `routes: RouteSuggestion[] | null`.
- Pure helpers: `normaliseSession`, `addTimeline`, `setStatus`, `toggleChecklist`, `daysSince`, `isFollowUpDue`, `lastActivity`, `formForRoute(route)` (= `route.formIds[0] ?? 'fallback_letter'`). Import from `lib/complaints`.

## Store (`lib/session/store.ts`)
- Settings: `mode: AppMode | null` (null = not chosen, treat as citizen), `citizenProfile: {name?, mobile?, district?, address?}`, `writer` (writer mode only), `retentionDays: null|30|90|365` (null = keep).
- `listComplaints(now?)` (= `listSessions`): normalised, newest first. Purges empty drafts (no story, still draft) after 24 h; with `retentionDays`, purges records whose last activity is older.
- `getComplaint(id)`, `updateComplaint(id, patch)` (returns saved record or null), `deleteComplaint(id)`, `saveSession`, `makeSessionId`.
- The app shell auto-saves `state.session` on every change and persists `SET_LANG`, `SET_PROFILE`, `SET_MODE`.

## Screens and events
```
language --SET_LANG--> setup --SET_PROFILE | SET_MODE--> dashboard
dashboard --NEW_COMPLAINT{sessionId,createdAt,onBehalfOf?}--> listening
dashboard|complaint --OPEN_COMPLAINT{session}--> complaint | preview | filling | checklist | listening
listening --SUBMIT_STORY--> suggesting --SUGGESTIONS_OK{suggestions,routes}--> choosingForm
                                       --SUGGESTIONS_FAIL--> listening (ask to repeat)
choosingForm --ACCEPT_ROUTE{routeId}--> checklist   (unknown routeId: no-op)
choosingForm --ACCEPT_FORM{formId}--> filling ; --REJECT_FORM--> listening
checklist --TOGGLE_CHECKLIST{group,key,done?}--> checklist
checklist --CHECKLIST_CONTINUE--> questions (formId = formForRoute(route))
questions ⇄ CONFIRM/CORRECTION/FILL_OK (answers; Next = CORRECTION if changed, then CONFIRM)
questions --QUESTIONS_DONE--> filling (the form-only screen; needs formId)
filling ⇄ CONFIRM/CORRECTION/FILL_OK ; filling --DESCRIBE_OK--> describing --OPEN_PREVIEW--> preview --PRINTED--> printed
filling|describing|preview|printed --FORM_DONE--> nextSteps
filling|describing|preview|printed --BACK_TO_QUESTIONS--> questions (values and description kept; printed → status filling)
nextSteps --MARK_FILED{at, referenceNo?}--> complaint (trackStatus filed, 'filed' event)
complaint --UPDATE_COMPLAINT{at, patch?, status?, log?{kind: note|followup, text?}}--> complaint
any in-app screen (incl. error) --BACK_TO_DASHBOARD--> dashboard (session kept)
dashboard|any in-app screen (incl. error) --GO_LANDING--> landing (landingInApp; session kept)
landing (landingInApp) --START--> dashboard ; SET_LANG there only switches the language
SET_LANG, SET_MODE, OFFLINE, ONLINE: legal everywhere. Illegal events return the same object.
```
`OPEN_COMPLAINT` resume order: tracked (not draft) → complaint; printed → preview; formId → filling; routeId → checklist; else listening.

## Routes (ADR-018, `lib/app/routes.ts`, `lib/app/useRouteSync.ts`)
| Path | Screens |
|---|---|
| `/` | landing |
| `/language`, `/setup` | language, setup |
| `/dashboard` | dashboard |
| `/complaints/new` | listening, suggesting, choosingForm, error (from suggesting) |
| `/complaints/[id]` | complaint |
| `/complaints/[id]/checklist` | checklist |
| `/complaints/[id]/questions` | questions (the step index is page state: steps add no history entries) |
| `/complaints/[id]/form` | filling, describing, error (from filling/describing) |
| `/complaints/[id]/preview` | preview, printed |
| `/complaints/[id]/next-steps` | nextSteps |

```
NAVIGATE{target, session?}  (URL → reducer; only the app's route sync sends it)
landing|language|setup  → landing | language | setup (setup needs uiLang); nothing else
dashboard|in-app        → dashboard (as BACK_TO_DASHBOARD)
                        → complaint | checklist | questions | filling | preview | nextSteps | listening, with a stored session (id ≠ ''):
                          checklist needs a catalogue routeId; filling/preview need formId;
                          questions needs formId or a catalogue routeId (then formId = formForRoute) and not filed;
                          nextSteps needs routeId or formId and not filed; listening needs not filed.
                          Session loads as-is; filling of a printed session sets status filling (as BACK_TO_FILLING).
landing (landingInApp) → as from the dashboard (Back/Forward into the app); never language/setup
Same screen and same session, or anything else: no-op (same object).
```
`/` always shows the landing, on a first visit, a load or refresh, Back/Forward onto it, or the header's Home (`GO_LANDING` for a configured user; their open complaint stays saved). Start goes to `/dashboard`. Deep links such as `/dashboard` open their own screen.
`/complaints/new` on a load or a link starts a fresh draft (`NEW_COMPLAINT`); on Back/Forward it resumes the in-memory draft whose id the history entry carries.

## Suggestion contract (`POST /api/suggest`)
Request `{text ≤ 4000, uiLang: hi|en|ta, demo?}`. Response:
`{requestId, routes: RouteSuggestion[≤3], suggestions: Suggestion[] (legacy form view), source: 'llm'|'keywords'|'demo', understood}`,
`RouteSuggestion = {routeId, reason ≤ 160 chars, confidence 0..1}`.
Server guarantees: every `routeId` exists in the catalogue (unknown/duplicate dropped), confidence clamped, reason cut. Empty `routes` means ask the user to repeat (FR-13: top confidence < 0.6, or the model saw < 2 facts). No key, provider error or invalid output twice → keyword ranker (`source: 'keywords'`, reason like `Matched: bill, meter`). The ranker covers English, Tanglish, Tamil script, Hindi (Devanagari) and Hinglish; Devanagari keywords match whole words, with nukta and chandrabindu variants folded. In demo mode a sentence with no recorded fixture also falls back to the ranker (`source: 'keywords'`) instead of returning 404. Rate limited; bodies never logged.
Client-side offline: `suggestRoutesLocally(text, uiLang)` returns the same `RouteSuggestion[]`; `rankRoutes(text, COMPLAINT_ROUTES)` gives scores and matched keywords.
Demo: `SAMPLE_STORY_TN` (`lib/ai/fixtures.ts`, server import) with `demo: true` replays `fixtures/sample-tn-electricity.json` for suggest and for `/api/fill` with `formId: 'fallback_letter'`.

## Checklist
`checklistForRoute(route)` returns `{details, documents}`, each `{items, generalGuidance}`. A group uses the route's official items when it lists any; otherwise `GENERAL_CHECKLIST` items with `generalGuidance: true`. The UI must label those "general guidance", never "official". Detail items have `key`; document items use `documentKey(index)` (`doc_0`, ...) as the checklist key. Labels are `{en, ta, hi}` drafts, not yet reviewed.

## Questions and the form screen (ADR-019)
After the checklist, `lib/app/questions.ts` asks the form's basic fields one at a time: every required non-longtext field in form order, then up to `MAX_OPTIONAL` (4) optional ones; the longtext description is never asked. Controls per type: text, digits (numeric, live count, `lengths.check` blocks Next), choice (radios up to 8 options, else a select; `canonicalChoice`), date. Suggestions come from Settings (citizen profile; writer mode only `onBehalfOf` as the name) and, for the letter, the route's authority as addressee; they are stored only when the user presses Next. If the story is set and nothing is filled yet, the questions call `/api/fill` once (all server checks apply); asked values come back held as `unsure` until confirmed. Failure or no key: plain questions, no error. The form screen (`filling`, `describing`) is the form alone (no chat); the chat is only for describing the problem and choosing the route.

## Filling
Most TN routes have `formIds: []`, so the form is `fallback_letter`, an editable complaint letter to copy or print. `/api/fill` and its checks are unchanged.
