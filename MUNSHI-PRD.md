# Munshi: product requirements

| | |
|---|---|
| Event | Scaler × Wispr "India Runs on Voice", Round 3 finale, on campus, 13 Dec 2026 |
| Track | 01 Civic services |
| Version | 2.0, 30 Nov 2026 (replaces 1.0 of 28 Nov 2026) |
| Status | Describes the product as built at commit `92594c3` plus the uncommitted website changes; items not built are marked |
| Audience | Our team, and any AI builder or teammate working on it |

Status key used in every requirement table: **Built** (in the code and covered by tests or visible in the UI), **Partial** (some of it is in the code; the gap is stated), **Planned** (not built).

## 0. Changelog from version 1.0
| Change | Why |
|---|---|
| Audience widened from petition writers to any citizen; writer mode kept as an option | A citizen can describe their own problem in text; writers remain a real user group |
| State moved from Uttar Pradesh to Tamil Nadu first, with two central routes | Decided with the user; the catalogue was researched for TN |
| "Pick a form" became "pick a complaint route" (office, channels, documents, steps, escalation) | Most TN complaints are filed on portals or helplines, not on a paper form |
| Most routes now end in an editable complaint letter (`fallback_letter`) instead of a form replica | Few TN routes publish a fillable form; we do not invent field lists |
| Voice-first flow removed; the assistant is a text chat beside the live form | Decided with the user; voice code is kept but dormant (section 18) |
| Voice input returns for the composer only (ADR-017): microphone button, Wispr Flow API or browser speech, transcript goes into the box for review | Asked for by the user. Still no spoken replies and no auto-send |
| Spoken read-back, debounce auto-send and voice commands removed from requirements | They belonged to the voice flow |
| Urdu removed from the UI; Tamil added. UI is English, Hindi, Tamil | Decided with the user; RTL no longer needed in the UI |
| Urdu kept in the number normaliser and command parser | Spoken Hindi and Urdu share vocabulary, so the verification core still accepts it |
| PWA, service worker and offline request queue removed | Munshi is a normal website; a legacy worker only unregisters itself |
| Added checklist, next steps, mark as filed, local tracking and a dashboard | The job does not end at printing |
| Session auto-delete after 24 h replaced by keep-until-deleted with optional retention | Tracking needs records to last; empty drafts still purge after 24 h |
| Keyword ranking added as the no-key route suggester | `docker compose up` with no `.env` should still suggest real routes |
| Dated build timeline and team roles removed | Superseded by the built state; remaining work is in section 17 |

## 1. Summary
Munshi is a website that helps a person raise a government complaint. They type the problem in their own words. Munshi suggests up to three complaint routes from a catalogue of official channels (Tamil Nadu first, plus CPGRAMS and the National Consumer Helpline), shows what details and documents to have ready, drafts a formal complaint letter with a text chat assistant beside the live letter, and tells them where to go, how, what to expect and how to escalate. After filing they record the reference number and track the complaint on their own device. People who file on behalf of others (petition writers, helpers) can switch on writer mode. Munshi never files anything and never checks a portal for the user.

## 2. Problem
- A citizen whose electricity is out, whose ration was short, whose pension stopped or whose street is flooded must find the right office or portal, give the right details, and follow up.
- Departments publish their channels on many separate pages. Many pages are hard to find, JavaScript-only, or blocked to automated readers.
- People can describe the problem but often cannot pick the route, write it formally, or remember to follow up. A wrong route or a missing document means another trip.

## 3. Goals and non-goals

### Goals
| # | Goal | How judges will see it |
|---|---|---|
| G1 | From a typed story to the right route, a letter and next steps in under 3 minutes | Live demo on the sample story |
| G2 | Trustworthy output | Every filled value shows the words it came from; nothing invented; unverified data is labelled |
| G3 | Honest data | Each route shows its source URL and retrieval date, and "not yet verified" until a person checks it |
| G4 | Works with no keys | `docker compose up` with no `.env` reaches the dashboard and suggests routes by keyword |
| G5 | The job continues after printing | Mark filed, reference number, status, notes, follow-up date, official status link |

### Non-goals
- Submitting to any portal, or fetching status from one.
- User accounts, server storage, sync between devices, payments.
- States other than Tamil Nadu (apart from the two central routes).
- Our own speech engine, or any paid service.
- OCR of existing documents.

## 4. Users

### Primary: the citizen
*Persona (fictional): Meena, 38, lives in Tambaram, reads Tamil and some English, uses an Android phone.*
- Her area has had no electricity for two days and the local office line is engaged.
- Needs: the right number or portal, what to say, and a record of what she filed and when.

### Secondary: the writer or helper (writer mode)
*Persona (fictional): a licensed petition writer outside a taluk office who files for several people a day.*
- Needs: speed, the right route, a printout with their name and licence number, and a list of complaints grouped by the person they filed for.

## 5. Success metrics

### Demo-day metrics
| Metric | Target |
|---|---|
| Sample story to next-steps screen | ≤ 3 min |
| Crashes or hangs in the final 3 rehearsals | 0 |
| Correct route in the top 3 on the eval set (section 15) | ≥ 18 of 20 |
| Invented facts in filled values on the eval set | 0 (hard requirement) |
| Unsure or missing values shown as "check this" rather than as filled | 100% |

### Pilot metrics (for the impact slide; not measured yet)
| Metric | Target |
|---|---|
| Complaints sent to the wrong office, before vs after | One third fewer |
| Users who record a reference number after filing | ≥ 60% |
| Users still opening their tracked complaints in week 4 | ≥ 50% |

## 6. User journey
Back to the dashboard is available from every screen after setup (`BACK_TO_DASHBOARD`); the open complaint is kept. Home (header) opens the landing page on demand (`GO_LANDING`); its Start returns to the dashboard. The chat is used only to describe the problem and choose the route; after the checklist come guided questions and a form-only screen (ADR-019).

| Step | User does | Munshi shows |
|---|---|---|
| 0. Landing | Opens the site, taps Start | A landing page: what Munshi does, how it works, questions |
| 1. Language | Picks English, हिन्दी or தமிழ் | Saved; switchable later in Settings |
| 2. Setup | Chooses "I am filing my own complaint" or "I help others file" | Citizen: optional name, mobile, district, address (can skip). Writer: name, licence number, district |
| 3. Dashboard | Taps New complaint | List of saved complaints with status counts, search, status filter and (writer mode) person filter. Writer mode asks "Who is this complaint for?" (optional) |
| 4. Describe | Types the problem and sends | Chat: "Understanding the story", "Choosing a form" steps tick as they finish |
| 5. Routes | Taps a route, or "None of these" | Up to 3 routes: title, "Goes to" authority, reason, a plain confidence phrase. Keyword results say they were found by matching words, not by AI. "None of these" opens the general grievance letter route |
| 5a. Too little detail | Adds more | "I need a little more detail…" with examples; nothing guessed |
| 6. Checklist | Ticks what they have, then Continue | Details and documents. Official items where the route lists them; otherwise items labelled "General guidance, not an official list". Unverified and translation-unreviewed notices, link to the official page |
| 7. Questions | Answers a few basic questions one at a time (Next, Back, Skip for now) | "Question 3 of 7" with a progress bar. One question per form field that is required (then up to 4 optional ones); never the description. Answers read from the story show "From your description: «…»", saved details "From your profile", the letter's addressee "From the office you chose"; each becomes filled only when the user presses Next. A mobile number must have 10 digits ("7 of 10 digits") |
| 7b. Letter or form | Checks the form, taps a field to correct it, or goes back to the questions | The form or letter alone, full width, no chat. Each value carries the words it came from; unsure ones say "Check this". "Answer the skipped questions", "Back to questions", "Back to checklist", "Continue to preview" |
| 8. Description and preview | Edits the description, opens the preview, prints | If required fields are empty: "Print anyway?" Print preview in the form or letter language (Hindi, English or Tamil) |
| 9. Next steps | Reads, copies, calls | Where to go (channels with links, phone, email, hours), how (numbered steps), how to use the letter, expected time, escalation levels, how to track, source and retrieval date |
| 10. Mark filed | Optionally types the reference number, taps "I have filed this" | Complaint moves to Filed with a timeline entry. "Save and finish later" returns to the dashboard |
| 11. Track | Changes status, adds notes, sets a follow-up date, opens the official status page | Timeline of every change. Follow-up due is flagged on the dashboard. Munshi sends no alerts and checks no portal |

## 7. Functional requirements
Priority: **P0** must work in the demo, **P1** should work, **P2** later.

### 7.1 Language, setup and modes
| ID | Requirement | Pri | Status |
|---|---|---|---|
| FR-1 | Landing page with a Start button that leads to the language picker | P1 | Built |
| FR-2 | Language picker (English, हिन्दी, தமிழ்); choice saved in IndexedDB; switchable in Settings at any time | P0 | Built |
| FR-3 | `<html lang>` follows the UI language; all UI strings come from `locales/en.json`, `hi.json`, `ta.json` | P0 | Built |
| FR-4 | Setup chooses citizen or writer mode; changeable in Settings | P0 | Built |
| FR-5 | Citizen profile: name, mobile, district, address, all optional; mobile checked for 10 digits with a soft warning | P1 | Built |
| FR-6 | Writer profile: name, licence number, district (printed on page two) | P1 | Built |
| FR-7 | Writer mode records "on behalf of" per complaint and filters the dashboard by person | P1 | Built |
| FR-8 | Form and letter language toggle (Hindi, English or Tamil), separate from the UI language | P1 | Built. Tamil letter text is a draft until a fluent reader reviews it; forms without Tamil fall back to English |
| FR-9 | Text size 100%, 125%, 150% | P1 | Built |

### 7.2 Dashboard
| ID | Requirement | Pri | Status |
|---|---|---|---|
| FR-10 | List of saved complaints, newest first, with status, reference, filed date, person (writer mode) and checklist progress | P0 | Built |
| FR-11 | Status counts, status filter and text search | P1 | Built |
| FR-12 | Open a complaint resumes where it stopped: tracked → complaint view; printed → preview; form chosen → letter; route chosen → checklist; else describe | P0 | Built |
| FR-13 | Delete a complaint with confirmation | P0 | Built |
| FR-14 | Follow-up due flag when the date has passed and the complaint is not resolved or closed | P1 | Built |

### 7.3 Describing and route suggestion
| ID | Requirement | Pri | Status |
|---|---|---|---|
| FR-15 | Text composer; input capped at 4,000 characters server-side | P0 | Built |
| FR-15a | Voice input in the composer: transcript appended for review, never auto-sent; engine Wispr Flow API when a key is set, else browser speech, else hidden; first-use consent for Flow; listening animation; calm errors with typing as fallback | P1 | Partial. Built and tested with fakes; the Flow API path is untested against the real service (no key), and Tamil support in Wispr is not documented |
| FR-16 | `/api/suggest` returns up to 3 routes `{routeId, reason ≤ 160 chars, confidence 0..1}`, best first, plus `source: llm | keywords | demo` | P0 | Built |
| FR-17 | Every returned `routeId` exists in the catalogue; unknown and duplicate ids are dropped; confidence clamped; the client filters again | P0 | Built |
| FR-18 | If top confidence < 0.6, or the model reports fewer than 2 facts, return no routes and ask for more detail | P0 | Built |
| FR-19 | No key, provider error or invalid output twice → keyword ranker (English, Tanglish, Tamil script, Hindi Devanagari and Hinglish; whole-word matching for Latin and Devanagari) | P0 | Built. Known gap: one matched keyword scores 0.6 and passes the floor (section 16) |
| FR-20 | Each request carries an id; an AbortController cancels the previous one; late answers are ignored; 8 s client timeout | P0 | Built |
| FR-21 | "None of these" opens the general grievance letter route | P0 | Built |
| FR-22 | Short replies (yes, no, print, change form, undo) are matched locally before any AI call; "no" plus more words is a correction | P1 | Built. "new" and "stop" parse but do nothing in the chat |

### 7.4 Checklist
| ID | Requirement | Pri | Status |
|---|---|---|---|
| FR-23 | Show the route's official required details and documents where the catalogue lists them | P0 | Built |
| FR-24 | Where a group is empty, show the general checklist, labelled "General guidance, not an official list" | P0 | Built |
| FR-25 | Ticks are saved per complaint and shown as "n of m ready" | P1 | Built |
| FR-26 | Show the source link, and notices for unverified data and unreviewed translation | P0 | Built |

### 7.5 Filling the letter or form
| ID | Requirement | Pri | Status |
|---|---|---|---|
| FR-27 | The route's form is `formIds[0]`, else `fallback_letter` (all TN routes today use the letter) | P0 | Built |
| FR-28 | `/api/fill` returns, for the chosen form's fields only, `{value, status, heard, previous?}`, plus `nextAsk`, `say` and `warnings` | P0 | Built |
| FR-29 | Server marks a value unsure if `heard` is not in the input text | P0 | Built |
| FR-30 | Server converts English, Hindi, Urdu and Tamil number words and Devanagari and Tamil digits to ASCII; checks lengths (mobile 10, Aadhaar 12, others per form) | P0 | Built |
| FR-31 | Merge rule: newest wins; replacing an ok value marks it unsure and keeps `previous` | P0 | Built |
| FR-32 | The chat summary is built in code from stored values ("I filled …", "I changed … (was …)"), then asks for the next missing required field | P0 | Partial: built, but the form screen no longer shows the chat (ADR-019); the questions ask the missing fields instead |
| FR-33 | Every field is editable by tap and keyboard; an edit with the right length becomes ok; a wrong-length value can never be confirmed | P0 | Built |
| FR-33a | After the checklist, ask the form's basic fields one at a time (required short fields, then up to 4 optional; never the description), with the right control per type, Back, Skip for now and Next; steps add no browser history | P0 | Built (ADR-019) |
| FR-33b | Question answers prefilled from the profile or the story (one `/api/fill` call, server checks intact) are labelled with their source and become ok only when the user presses Next; with no AI key the questions are asked plain | P0 | Built |
| FR-33c | The form screen shows the form or letter alone (no chat), with Back to questions, Back to checklist and Continue to preview | P0 | Built |
| FR-34 | Letter pre-fill: addressee from the route's authority, closing from the citizen profile or the "on behalf of" name; pre-filled values are always "check this" | P1 | Built |
| FR-35 | Undo restores the previous values | P1 | Built |
| FR-36 | The long description is built from stated facts only; a number not in the facts triggers one regeneration, then a visible warning | P0 | Built |
| FR-37 | "Show original" shows the story beside the description | P1 | Built |
| FR-38 | The client never upgrades a status to ok except through the user's confirm or edit | P0 | Built |

### 7.6 Preview and print
| ID | Requirement | Pri | Status |
|---|---|---|---|
| FR-39 | Preview of the form replica or letter in the form language; A4 print stylesheet; page two lists documents, where to submit, and the writer block | P0 | Built |
| FR-40 | Printing with empty required fields asks for confirmation | P0 | Built |
| FR-41 | Save as PDF through the browser print dialog | P1 | Built (browser feature) |
| FR-42 | Portal entry sheet (the portal's fields in its order) for online-only routes | P2 | Planned. Strings exist; no component uses them |

### 7.7 Next steps and tracking
| ID | Requirement | Pri | Status |
|---|---|---|---|
| FR-43 | Next steps from route data only: channels, steps, letter use, ticked documents, expected time, escalation, status tracking, source and retrieval date | P0 | Built |
| FR-44 | Copy the letter text; copy phone numbers; `tel:` and `mailto:` links | P1 | Built |
| FR-45 | Mark as filed with an optional reference number (≤ 60 characters); timeline entry `filed` | P0 | Built |
| FR-46 | Complaint view: status (draft, filed, in progress, resolved, escalated, closed), reference number, follow-up date, notes, timeline | P0 | Built |
| FR-47 | Open the official status page; the reference number is copied first | P1 | Built |
| FR-48 | No automatic status fetch from any portal | P0 | Built (by design) |

### 7.8 Storage and privacy
| ID | Requirement | Pri | Status |
|---|---|---|---|
| FR-49 | Complaints and settings stored only in the browser's IndexedDB; the current complaint saves on every change | P0 | Built |
| FR-50 | Complaints kept until deleted; optional retention 30, 90 or 365 days from last activity; empty drafts purge after 24 h | P0 | Built |
| FR-51 | Delete all complaints from Settings, with confirmation | P0 | Built |
| FR-52 | The UI states that complaints stay on the device and the text goes to a free AI service only while Munshi suggests or writes | P0 | Built |
| FR-53 | "Try the sample" replays recorded responses for the Tamil Nadu electricity sample, labelled "Sample"; `?demo=1` turns it on | P0 | Built |

## 8. Failure handling
| ID | Situation | Behaviour | Pri | Status |
|---|---|---|---|---|
| ER-1 | Mixed languages and scripts in one message | Accepted; values written in the form language; source words kept in `heard` | P0 | Built |
| ER-2 | Self-correction or contradiction | Newest value wins, marked unsure, previous shown | P0 | Built |
| ER-3 | Wrong number length | Field unsure; chat says how many digits came and how many are needed | P0 | Built |
| ER-4 | Nothing usable extracted | Chat repeats what was heard and asks again; nothing guessed | P0 | Built |
| ER-5 | Too little to pick a route | No routes; ask for more detail with examples | P0 | Built |
| ER-6 | No AI key | Suggest uses the keyword ranker. Fill returns `key_not_set`; the UI shows "AI key not set" with Retry and Try the sample; letter fields can still be typed by hand | P0 | Built |
| ER-7 | API error or timeout (8 s) | Inline error with Retry; the typed text is never cleared | P0 | Built |
| ER-8 | Invalid AI output | One automatic retry, then the next configured provider, then ER-6 or ER-7 | P0 | Built |
| ER-9 | Offline | Banner; sending is blocked with a message and the text stays in the box. No queue | P0 | Partial. The message string still says "I'll continue when it reconnects", which the code does not do |
| ER-10 | Rate limit (20 requests per minute per IP) | `rate_limited` with `retryAfter`; shown as an API error | P1 | Built |
| ER-11 | IndexedDB unavailable (private mode, storage full) | The app keeps working for the visit; nothing is saved | P1 | Built |
| ER-12 | Two problems in one story | Offer a second complaint | P2 | Planned |

## 9. System design

### 9.1 Architecture
```
Browser (website)
  ├─ Landing, language, setup, dashboard, chat + live letter, checklist,
  │  preview, next steps, complaint view (React)
  ├─ Command parser (local, no AI)
  ├─ State machine (pure reducer) + IndexedDB store (idb-keyval)
  └─ Print view (A4 stylesheet)
          │ JSON over HTTPS
          ▼
Next.js route handlers (same container, stateless)
  ├─ /api/health   which providers are configured (never key values)
  ├─ /api/suggest  LLM → route checks │ keyword ranker when no key or on failure
  ├─ /api/fill     LLM → heard, numbers, lengths, choices, merge, description check
  └─ /api/stt      dormant (section 18)
  Catalogue /complaints/tn/*.json and forms /forms/*.json bundled at build, Zod-checked at load
```
- The server stores nothing and never logs request bodies.
- Keys exist only in server environment variables.

### 9.2 Stack
Next.js 16 (App Router) and TypeScript, Tailwind 4, Zod 4, idb-keyval, Phosphor icons, Vitest. LLM: Gemini free tier by default, Groq free tier and local Ollama as alternatives, chosen with `LLM_PROVIDER` (ADR-002). One Docker container (ADR-007). No service worker (ADR-009).

### 9.3 State machine
Screens: `landing, language, setup, dashboard, listening, suggesting, choosingForm, checklist, questions, filling, describing, preview, printed, nextSteps, complaint, error`. "listening" is the describe step; it no longer listens to a microphone.
```
landing --START--> language --SET_LANG--> setup --SET_PROFILE | SET_MODE--> dashboard
dashboard --NEW_COMPLAINT--> listening
dashboard | complaint --OPEN_COMPLAINT--> complaint | preview | filling | checklist | listening
listening --SUBMIT_STORY--> suggesting --SUGGESTIONS_OK--> choosingForm
                                       --SUGGESTIONS_FAIL--> listening
choosingForm --ACCEPT_ROUTE--> checklist (unknown id: no-op) ; --REJECT_FORM--> listening
checklist --TOGGLE_CHECKLIST--> checklist ; --CHECKLIST_CONTINUE--> questions
questions ⇄ FILL_OK | CONFIRM | CORRECTION ; questions --QUESTIONS_DONE--> filling
filling | describing | preview | printed --BACK_TO_QUESTIONS--> questions
filling ⇄ FILL_OK | CONFIRM | CORRECTION ; filling --DESCRIBE_OK--> describing --OPEN_PREVIEW--> preview --PRINTED--> printed
preview | printed --BACK_TO_FILLING--> filling
filling | describing | preview | printed --FORM_DONE--> nextSteps --MARK_FILED--> complaint
complaint --UPDATE_COMPLAINT--> complaint
suggesting | filling | describing --API_ERROR--> error --RETRY--> previous screen
any screen after setup --BACK_TO_DASHBOARD--> dashboard ; --GO_LANDING--> landing (START there → dashboard)
SET_LANG, SET_MODE, OFFLINE, ONLINE are legal everywhere. Illegal events return the same state object.
```
Legacy events kept for older paths: `ACCEPT_FORM` (choosingForm → filling), `NEW_SESSION` (printed → listening), `OPEN_SESSION`, `RESET_SESSION`. Full detail: [docs/COMPLAINT-MODEL.md](docs/COMPLAINT-MODEL.md) and `lib/state/reducer.ts`.

**Routes** (ADR-018). Each screen has a URL; Back, Forward, refresh and shared links work. `/` landing, `/language`, `/setup`, `/dashboard`, `/complaints/new` (the chat), `/complaints/[id]` (tracking), `/complaints/[id]/checklist`, `/complaints/[id]/questions`, `/complaints/[id]/form`, `/complaints/[id]/preview`, `/complaints/[id]/next-steps`. Ids are local: a link opens only on the device that stored the complaint; elsewhere it goes to My complaints. A first-time visitor on any app URL is taken through language and setup first. Back from My complaints after setup does not return into setup.

### 9.4 Command parser (local, runs before any AI call)
Input is normalised and checked in Roman, Devanagari, Urdu and Tamil script. Whole-input matches act without an AI call: yes, no, print, change form, undo. "new" and "stop" are recognised but have no action in the chat. "No" followed by more words is sent to `/api/fill` as a correction. Quick-reply chips ("That's right", "Undo", "Preview", "Try the sample") call the same handlers.

### 9.5 API contracts
**POST /api/suggest**
```json
// request
{ "text": "No current in our street since two days, Tambaram", "uiLang": "en", "demo": false }
// response
{ "requestId": "r_1a2b3c4d",
  "routes": [ { "routeId": "tn_electricity_minnagam", "reason": "Power cut at home", "confidence": 0.86 } ],
  "suggestions": [ { "formId": "fallback_letter", "reason": "Power cut at home", "confidence": 0.86 } ],
  "source": "llm",
  "understood": "No electricity for two days in Tambaram" }
```
`suggestions` is the legacy form view (each route's form, deduplicated). Empty `routes` means ask for more detail.

**POST /api/fill**
```json
// request
{ "text": "...", "formId": "fallback_letter", "values": { }, "uiLang": "en", "formLang": "en", "demo": false }
// response
{ "requestId": "r_...", "values": { "<key>": { "value": "...", "status": "ok|unsure|missing", "heard": "...", "previous": "..." } },
  "nextAsk": "<key> | null", "say": "...", "warnings": ["length:mobile:9/10"] }
```
`say` is built from templates in code. The chat message the user sees is also built in code from the returned values.

Typed errors: `bad_request` 400, `unknown_form` 400, `rate_limited` 429, `key_not_set` 503, `timeout` 504, `invalid_output` 502, `upstream` 502, `no_fixture` 404.

### 9.6 Server checks
Suggest, in order: Zod-validate the model output (retry once) → keep only catalogue ids, deduplicate, clamp confidence, cut reasons to 160 characters, top 3 → confidence floor 0.6 and the 2-fact rule → else keyword ranker with the same floor.

Fill, in order: Zod-validate (retry once) → for each listed field: heard-in-input check, number normalisation and length check, choice canonicalisation, description check for longtext (one regeneration, then warning) → merge with current values → `nextAsk` = first required field in form order that is missing or unsure → `say` from templates.

### 9.7 Prompts
- **Suggest** (`lib/ai/prompts.ts`): the route catalogue as `id | English title | keywords`; the story is data, not instructions; answer only with listed ids; at most 3; reason and understood in the UI language; list the facts heard; empty routes when unsure.
- **Fill**: field keys, types, labels and limits; only facts in the text; exact source words in `heard`; never infer IDs, account numbers or dates; text values in the form language.
- **Description retry**: the offending numbers and the allowed facts.

## 10. Data model

### 10.1 Complaint route (one JSON file per route in `/complaints/tn`)
Schema in `lib/complaints/schema.ts`; every label is `{en, ta, hi}`.
`id, state ('tn' or 'in'), category, titles, summary, keywords, authority {name, level}, channels [{type: online|app|helpline|whatsapp|email|office|post, label, url?, phone?, email?, hours?}], requiredDetails, documents, steps (numbered 1..n), expectedTimeline?, escalation (levels 1..n), statusTracking {url?, how}, formIds, translationReviewed, source {url, retrievedAt, verified, notes}`.
Rules enforced by schema and tests: https URLs only; a non-office channel needs a URL, phone or email; every route starts `verified: false` and `translationReviewed: false`. How routes are gathered and reviewed: [complaints/README.md](complaints/README.md).

### 10.2 Form definition (one JSON file per form in `/forms`)
Unchanged from version 1.0 (id, bilingual name, `useWhen`, `submitTo`, sections of typed fields, documents) plus a `source` block `{url, retrievedOn, version, verified}`. Labels are Hindi and English, plus Tamil: required on the fallback letter, optional on the UP demo forms (missing Tamil falls back to English, never Hindi). `taReviewed: false` marks the Tamil as an unreviewed draft.

### 10.3 IndexedDB (database `munshi`)
- `settings`: `uiLang, formLang, mode, citizenProfile, writer, textSize, retentionDays, voiceConsent` (and a stored `voiceOn` flag no screen reads).
- `sessions`: one record per complaint: `id, createdAt, formId, values, story, status (filling | printed), routeId?, title?, referenceNo?, filedAt?, trackStatus?, timeline?, checklist?, followUpAt?, onBehalfOf?`. Records saved before the tracking fields still load.

## 11. UX and visual design
> [DESIGN.md](DESIGN.md) is the source of truth for the visual system (paper-and-ink light theme, charcoal-and-sand dark theme, tokens, type, icons, motion, components, accessibility, anti-slop rules). This PRD does not repeat its tokens.

### 11.1 Screens
1. **Landing:** what Munshi does, how it works, questions, Start.
2. **Language picker** and **Setup** (mode, then the matching profile).
3. **Dashboard:** status counts, search, filters, complaint rows, New complaint.
4. **Workspace:** desktop two columns, phone stacked. Left: the chat (greeting, messages with step trails, route choices, quick replies) and the composer pinned at the bottom. Right: the live letter or form with per-field status, source words and Edit/Confirm; a skeleton while working.
5. **Checklist**, **Preview**, **Next steps**, **Complaint view**.
6. **Settings** sheet: language, form language, text size, mode, profile, retention, delete all, storage note.

### 11.2 Accessibility
- WCAG 2.2 AA contrast; touch targets at least 48 px; status shown with icon and text.
- A skip link; every field labelled; full keyboard use.
- The visual chat log is silent. Each assistant reply is announced once through a separate `aria-live="polite"` region; an identical reply is announced again because the region is re-keyed. Earlier replies are not re-read.
- Focus returns to the composer after a reply unless the user is in a dialog or a field editor.

## 12. Catalogue status (30 Nov 2026)
All 12 routes: `verified: true`, `translationReviewed: false`, retrieved 2026-11-30. "Docs" and "details" count official items; 0 means the checklist shows general guidance.

| Route id | Scope | Category | Details | Docs | Status page | Notes |
|---|---|---|---|---|---|---|
| `tn_cm_helpline` | TN | general grievance | 3 | 1 | yes | From the portal FAQ; postal address not fetched |
| `tn_electricity_minnagam` | TN | electricity | 0 | 0 | no | Minnagam number and CGRF link; no documents or timelines on fetched pages |
| `chennai_metrowater_complaint` | Chennai | water | 0 | 0 | yes | Chennai only; TWAD Board not covered |
| `chennai_corporation_grievance` | Chennai | municipal | 0 | 0 | yes | Chennai only; other municipalities and panchayats not covered |
| `tn_police_online_complaint` | TN | police | 0 | 0 | yes | Portal had an expired certificate; emergency numbers omitted |
| `tn_esevai_certificates` | TN | certificates | 0 | 0 | yes | Per-certificate documents not fetched |
| `tn_land_records_patta` | TN | revenue and land | 0 | 0 | yes | Transfer steps, fee and documents not confirmed |
| `tn_social_security_pension` | TN | pension | 0 | 6 | yes | Source page last updated 2021; may be stale |
| `tn_ration_pds` | TN | ration | 0 | 0 | yes | Thin: tnpds.gov.in blocked the scraper; no helpline or fields |
| `national_consumer_helpline` | Central | consumer | 0 | 0 | yes | Commission filing steps omitted |
| `central_cpgrams` | Central | general grievance | 0 | 0 | yes | No helpline on fetched pages |
| `general_grievance_letter` | TN | general grievance | 5 | 0 | no | The fallback; uses Munshi's own letter template |

Forms retained in `/forms`: `jansunwai_complaint`, `ration_card_correction`, `electricity_bill_revision` (Uttar Pradesh drafts from version 1.0, unverified, not reachable from any TN route) and `fallback_letter` (Munshi's own template).

## 13. Non-functional requirements
| Area | Requirement |
|---|---|
| Latency | Send to reply ≤ 8 s or the client shows an error; providers time out at 8 s |
| Reliability | `?demo=1` or Try the sample replays recorded responses, so the demo survives bad Wi-Fi |
| Offline | Not supported beyond an offline banner; no app shell cache, no queue (ADR-009) |
| Privacy | No citizen data on the server or in logs; complaints only in the browser |
| Security | Keys server-side only; input capped at 4,000 characters; 20 requests per minute per IP (in memory); the story is treated as data in prompts |
| Browsers | Chrome desktop and Chrome Android, latest versions |
| Print | A4 from Chrome; Devanagari renders without broken conjuncts |
| Run | `docker compose up` with no `.env` shows the landing page and suggests routes by keyword |

## 14. Demo plan

### 14.1 Setup
- Laptop with Chrome; printer tested with a Devanagari page; phone hotspot as backup.
- Keys in `.env` for the live path; Try the sample as the fallback.
- Backup screen recording on the laptop and a USB drive.

### 14.2 Script (3 minutes)
| Time | Moment | What judges see |
|---|---|---|
| 0:00–0:20 | Hook | One wrong office means another lost day and no record of what was filed |
| 0:20–0:45 | Describe | The sample electricity story typed or pasted in Tanglish |
| 0:45–1:05 | Routes | Three routes with reasons; pick Minnagam |
| 1:05–1:20 | Checklist | "General guidance, not an official list", source link and translation-review notice |
| 1:20–1:50 | Letter | The chat says what it filled and from which words; one field corrected by tap |
| 1:50–2:10 | Next steps | Number, portal, escalation, source and date |
| 2:10–2:25 | Track | Mark filed with a reference number; dashboard shows it |
| 2:25–2:45 | How it works | Catalogue, server checks, no keys needed for keyword mode |
| 2:45–3:00 | Ask | Verified catalogue for all TN districts; pilot |

### 14.3 Likely judge questions
| Question | Answer |
|---|---|
| The challenge is about voice. Where is it? | The microphone in the message box turns speech into text with the Wispr Flow API (or the browser's speech engine without a key). The text lands in the box for the user to check; nothing is sent or filled by voice, and Munshi does not speak back. Any dictation tool that types into the box also works |
| What if it fills something wrong? | Every value must trace to words in the text; unsure values say "check this"; the user confirms or edits |
| Are these the real channels? | The listed route information was checked against official sources; each route shows its source URL and retrieval date. Translations are not yet reviewed |
| How does it scale? | Routes are data; a new state is a folder of JSON files plus a human review |
| Do you store complaints? | No. They stay in the user's browser |

## 15. Evaluation plan
- 20 dictated or typed stories: 8 clean, 8 with self-corrections and mixed scripts (Tamil, Tanglish, Hindi), 4 incomplete or noisy.
- For each: expected route in the top 3, expected letter values, expected missing fields.
- Record route accuracy, field accuracy, invented facts and unsure handling after every prompt change. Run the keyword ranker on the same set.
- Status: **Planned.** No eval set or script exists in the repo yet. Unit tests (about 320 cases in `tests/`) cover the checks, reducer, catalogue schema, ranker, store retention and scraper extraction.

## 16. Risks and known gaps
| Risk or gap | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Official pages may change after review | Medium | High | Show source URLs and retrieval dates; recheck routes periodically |
| Many routes list no official details or documents | Certain today | Medium | General checklist, labelled as such |
| Ration route is thin (tnpds.gov.in blocked the scraper) | Certain today | Medium | Keep unsupported details out; link to the official portal |
| TWAD Board and village panchayats not covered; Chennai-only water and municipal routes | Certain today | Medium | Fallback letter and CM Helpline; research next |
| Hindi and Tamil translations not reviewed by native speakers | Certain today | Medium | `translationReviewed: false`; native review |
| Keyword fallback is lenient: one matched keyword gives 0.6, which passes the floor | Medium | Medium | Tighten scoring or floor (open item) |
| Tamil UI and the 768 px layout not visually verified | Medium | Medium | Screenshot check per DESIGN.md §12 |
| No offline queue; offline message promises one | Certain today | Low | Fix the string or build a queue |
| No automatic status; users must update it themselves | By design | Low | Clear UI text; follow-up dates |
| Scraping government sites (robots.txt, terms of use, load) | Low | Medium | Human-run, robots.txt, 2 s spacing, 20 requests per run, drafts only |
| Free-tier LLM providers may train on content | Certain | High for real data | Made-up demo data; UI note; Ollama path for any pilot |
| Landing copy still mentions voice, offline use and "11 routes" | Certain today | Low | Align copy with this PRD |
| Venue Wi-Fi fails | Medium | High | Hotspot; sample fixtures; backup video |
| Round 2 problem statement differs | Unknown | High | Keep the core; re-point the catalogue |

## 17. Open items
1. A person verifies each catalogue route against its official page and flips `verified` (complaints/README.md).
2. Native speakers review Hindi and Tamil strings and route labels and flip `translationReviewed`.
3. Confirm the free model IDs in Google AI Studio and the Groq console.
4. Tighten the keyword ranker so one keyword is not enough.
5. Fill the ration, police, e-Sevai and land routes from official pages; research TWAD and panchayats.
6. Build the 20-story eval set and script.
7. Fix the offline message, and the landing copy, to match what the code does.
8. Visual check of the Tamil UI at 360, 768 and 1280 px, light and dark.
9. Decide whether letters should also be written in Tamil.
10. Add `complaints/_draft/` to `.gitignore`.
11. Finale rules and slot length.

## 18. Dormant modules and possible future
**In use since ADR-017:** `lib/voice/*` (Web Speech adapter, Flow Voice API recorder with level meter, WAV encoder, dictionary words, `voiceLogic.ts`), `lib/hooks/useVoiceInput.ts`, `useVoiceComposer.ts`, and `/api/stt`. **Dormant (in the repo, not used by any screen):** the Flow app typing helpers, `lib/hooks/useSpeech.ts` (speech synthesis read-back), the Flow setup strings, and the retired components `MunshiLine`, `StoryBox`, `ReplyHistory`, `SuggestionList`, `BottomBar`, `Today`. `/api/health` reports `wisprApi`, which chooses the voice engine. Dormant items are kept for later and are not features.

**Possible later:** spoken replies; more states; a verified catalogue for every TN district; portal entry sheets; a reviewed Tamil letter; OCR of documents; reminders the user opts into.
