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
checklist --CHECKLIST_CONTINUE--> filling (formId = formForRoute(route))
filling ⇄ CONFIRM/CORRECTION/FILL_OK ; filling --DESCRIBE_OK--> describing --OPEN_PREVIEW--> preview --PRINTED--> printed
filling|describing|preview|printed --FORM_DONE--> nextSteps
nextSteps --MARK_FILED{at, referenceNo?}--> complaint (trackStatus filed, 'filed' event)
complaint --UPDATE_COMPLAINT{at, patch?, status?, log?{kind: note|followup, text?}}--> complaint
any in-app screen (incl. error) --BACK_TO_DASHBOARD--> dashboard (session kept)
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
| `/complaints/[id]/form` | filling, describing, error (from filling/describing) |
| `/complaints/[id]/preview` | preview, printed |
| `/complaints/[id]/next-steps` | nextSteps |

```
NAVIGATE{target, session?}  (URL → reducer; only the app's route sync sends it)
landing|language|setup  → landing | language | setup (setup needs uiLang); nothing else
dashboard|in-app        → dashboard (as BACK_TO_DASHBOARD)
                        → complaint | checklist | filling | preview | nextSteps | listening, with a stored session (id ≠ ''):
                          checklist needs a catalogue routeId; filling/preview need formId;
                          nextSteps needs routeId or formId and not filed; listening needs not filed.
                          Session loads as-is; filling of a printed session sets status filling (as BACK_TO_FILLING).
Same screen and same session, or anything else: no-op (same object).
```
`/complaints/new` on a load or a link starts a fresh draft (`NEW_COMPLAINT`); on Back/Forward it resumes the in-memory draft whose id the history entry carries.

## Suggestion contract (`POST /api/suggest`)
Request `{text ≤ 4000, uiLang: hi|en|ta, demo?}`. Response:
`{requestId, routes: RouteSuggestion[≤3], suggestions: Suggestion[] (legacy form view), source: 'llm'|'keywords'|'demo', understood}`,
`RouteSuggestion = {routeId, reason ≤ 160 chars, confidence 0..1}`.
Server guarantees: every `routeId` exists in the catalogue (unknown/duplicate dropped), confidence clamped, reason cut. Empty `routes` means ask the user to repeat (FR-13: top confidence < 0.6, or the model saw < 2 facts). No key, provider error or invalid output twice → keyword ranker (`source: 'keywords'`, reason like `Matched: bill, meter`). Rate limited; bodies never logged.
Client-side offline: `suggestRoutesLocally(text, uiLang)` returns the same `RouteSuggestion[]`; `rankRoutes(text, COMPLAINT_ROUTES)` gives scores and matched keywords.
Demo: `SAMPLE_STORY_TN` (`lib/ai/fixtures.ts`, server import) with `demo: true` replays `fixtures/sample-tn-electricity.json` for suggest and for `/api/fill` with `formId: 'fallback_letter'`.

## Checklist
`checklistForRoute(route)` returns `{details, documents}`, each `{items, generalGuidance}`. A group uses the route's official items when it lists any; otherwise `GENERAL_CHECKLIST` items with `generalGuidance: true`. The UI must label those "general guidance", never "official". Detail items have `key`; document items use `documentKey(index)` (`doc_0`, ...) as the checklist key. Labels are `{en, ta, hi}` drafts, not yet reviewed.

## Filling
Most TN routes have `formIds: []`, so the form is `fallback_letter`, an editable complaint letter to copy or print. `/api/fill` and its checks are unchanged.
