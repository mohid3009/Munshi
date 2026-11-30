# Munshi: architecture decision records

| | |
|---|---|
| Date | 30 Nov 2026 (first version 28 Nov 2026) |
| Status | Accepted for the finale build; describes the code at commit `92594c3` plus the uncommitted website changes |
| Inputs | Round 2 FAQ (any stack, must run with `docker compose up`, no real keys committed, main screen with no `.env`), MUNSHI-PRD.md 2.0, decisions taken with the user on 30 Nov 2026 |

## Changes in this revision
| ADR | Change |
|---|---|
| 001 | Superseded by ADR-010; amended by ADR-017 (voice input returns for the composer, not the form flow) |
| 017 | New: voice input is an optional composer feature (Wispr Flow API, else browser speech) |
| 002 | Updated: provider fallback chain, model defaults, keyword fallback for suggest |
| 003 | Superseded by ADR-010 (no spoken read-back) |
| 004 | Updated: forms kept as data; complaint routes moved to ADR-011; portal entry sheet not built |
| 005 | Updated: no-key behaviour now includes keyword route suggestion |
| 006 | Updated: website, current repo layout; 24 h auto-delete superseded by ADR-013 |
| 007 | Updated: current compose file; HTTPS profile not built |
| 008 | Updated: current test suites; eval set not built |
| 009–016 | New |

## Constraints from the Round 2 FAQ
| # | Constraint | What it forces |
|---|---|---|
| C1 | End users give input by voice | Originally drove ADR-001. Now met only by dictation tools typing into the text box (ADR-010); flagged as a risk in the PRD |
| C2 | Working prototype, not a full product | P0 scope first (PRD section 7) |
| C3 | Any stack, but it must run with Docker Compose | One `docker compose up` brings up everything |
| C4 | No working keys provided; `.env.example` lists every variable | Every external service sits behind an env var with a placeholder |
| C5 | Starts and shows the main screen with no `.env` and no keys | Every adapter has a no-key path; route suggestion works by keyword |

---

## ADR-001: Voice input is free by default; Wispr Flow is the primary experience
**Status.** Superseded by ADR-010 on 30 Nov 2026.

**Original decision (summary).** One `VoiceInput` interface with three adapters: browser Web Speech API (default mic), Wispr Flow desktop or keyboard app typing into the focused box, and the optional key-gated Flow Voice API through `/api/stt`.

**Why superseded.** The product moved from voice-first form filling to a text chat beside a live form, so the user can read and correct every value on screen before anything is printed. In-app speech recognition also sent audio to Google and was weaker than typed text on Hinglish and Tamil. The adapters (`lib/voice/*`, `lib/hooks/useVoiceInput.ts`, `/api/stt`) remain in the repo, unused by any screen. A user can still dictate with any tool that types into the text box.

## ADR-002: Free LLMs first, behind one provider switch
**Status.** Accepted, updated 30 Nov 2026.

**Context.** Two AI tasks: pick up to three complaint routes from a short story in English, Tanglish, Tamil or Hindi, and extract letter or form values with exact source quotes. Both need reliable JSON and low latency. Only free options are allowed (AGENTS.md hard rule 1).

**Decision.** One `LlmProvider` interface (`lib/ai/providers/`). `LLM_PROVIDER` picks the primary; the other configured providers are fallbacks in the order gemini, groq, ollama.

| Provider | Model variable and default | Cost | Notes |
|---|---|---|---|
| Google Gemini API, free tier (default) | `LLM_MODEL`, default `gemini-3.8-flash` | Free, no card | JSON-schema output |
| Groq, free tier | `GROQ_MODEL`, default `openai/gpt-oss-120b` | Free, no card, rate-limited | Fast; JSON mode |
| Ollama (`--profile local-llm`) | `OLLAMA_MODEL`, default `gemma3:4b`; `OLLAMA_URL` | Free, local | Nothing leaves the machine; slower and weaker on Hindi and Tamil |

- Suggest uses about 300 output tokens, fill about 1,500. The system prompt and the route catalogue go first in every call so prompt caching can reuse them.
- Every provider call has an 8 s timeout. Invalid JSON is retried once on the same route handler, then the chain moves to the next configured provider. A missing key moves straight down the chain; with nothing configured the typed `key_not_set` error surfaces.
- Whatever the model, the Zod schemas and server checks (ADR-012 for suggest, the heard, number, length, merge and description checks for fill) run on every response.
- `/api/suggest` never fails for lack of a key: it falls back to the keyword ranker (ADR-012). `/api/fill` returns `key_not_set` (503).

**Privacy rule.** Content sent on the Gemini free tier may be used to improve Google's products, and other free tiers may have similar terms. Demo data is made up, and the UI says the text goes to a free AI service while Munshi suggests or writes. Before any pilot with real people, use the Ollama path or get a data-protection review.

**Alternatives rejected.** Sarvam (small free credits, then paid); Claude and other paid APIs (hard rule 1).

## ADR-003: Read-back uses browser speech synthesis only
**Status.** Superseded by ADR-010 on 30 Nov 2026.

**Original decision (summary).** Replies spoken with `speechSynthesis` in the UI language, numbers digit by digit, text-only fallback when no voice exists.

**Why superseded.** With no voice in the form-filling flow, replies are shown as chat text and announced to screen readers through a live region (ADR-010). `lib/hooks/useSpeech.ts` and the read-back templates remain; the templates are still used to build the `say` text and the chat summaries, not for speech. The stored `voiceOn` setting is no longer read by any screen.

## ADR-004: Forms are versioned data files with recorded sources
**Status.** Accepted, updated 30 Nov 2026. Complaint routes are covered by ADR-011.

**Decision.**
- One JSON file per form in `/forms`, each with `source: { url, retrievedOn, version, verified }`. A schema test fails the build if a form lacks `source`, required fields or field types.
- The UI shows "Verified against official form" or "Modelled on official form" from that flag.
- Current files: `jansunwai_complaint`, `ration_card_correction`, `electricity_bill_revision` (Uttar Pradesh drafts from the first PRD, all `verified: false`, not linked from any Tamil Nadu route) and `fallback_letter` (Munshi's own complaint letter template, used by every TN route today).
- Form and letter labels exist in Hindi, English and Tamil (`formLang` is `hi`, `en` or `ta`). The complaint letter has all three; the three UP demo forms have Tamil for labels and sections only, and fall back to English where Tamil is missing (never to Hindi).

**Changed since 28 Nov.** The planned *portal entry sheet* for online-only forms was not built (its strings are in the locales, unused). The UP field-verification tasks are dropped from the open actions because the UP forms are no longer on the main path.

## ADR-005: Every feature degrades gracefully without keys
**Status.** Accepted, updated 30 Nov 2026.

**Decision.** `GET /api/health` returns `{ llm, llmProvider, wisprApi }` (booleans and the provider name, never key values). `llm` reflects the primary provider only. The UI reads it on load.

| Feature | Key set | No key |
|---|---|---|
| Landing, language, setup, dashboard, tracking | Works | Works (C5) |
| Route suggestion | LLM, then server checks | Keyword ranker; the chat says the results came from matching words, not AI |
| Letter or form filling | LLM, then server checks | "AI key not set" with Retry and **Try the sample**; fields can be typed by hand |
| Try the sample | Recorded responses for the Tamil Nadu electricity sample (`fixtures/sample-tn-electricity.json`), labelled "Sample" | Same |
| Checklist, preview, print, next steps | Works | Works |

## ADR-006: Architecture and runtime
**Status.** Accepted, updated 30 Nov 2026. The 24-hour auto-delete in the original is superseded by ADR-013; "PWA" is superseded by ADR-009.

**Decision.** One Next.js 16 app (TypeScript, App Router) serving the website and the API route handlers, in one container. UI, tokens, fonts, icons (Phosphor Regular) and motion follow [DESIGN.md](DESIGN.md).

```
Browser (website)
  ├─ Screens (React) driven by a pure reducer (lib/state/reducer.ts)
  ├─ Command parser (local)
  ├─ Store: IndexedDB via idb-keyval (settings, sessions)
  └─ Print stylesheet
                     │ JSON
                     ▼
Next.js route handlers (same container, stateless)
  ├─ /api/health
  ├─ /api/suggest ─► LlmProvider ─► route checks │ keyword ranker
  ├─ /api/fill ────► LlmProvider ─► heard, numbers, lengths, choices, merge, description check
  └─ /api/stt (key-gated; voice input, ADR-017)
  Catalogue and forms: static JSON imports, Zod-parsed at module load
```

- The server stores nothing and never logs request bodies. Keys exist only in server env vars.
- Rate limit: 20 requests per minute per IP, in memory, keyed on the first `x-forwarded-for` address or a shared bucket.
- Repo layout (main parts):

```
app/                    page, screens, components, API route handlers
lib/ai/                 providers/{gemini,groq,ollama,http,types}.ts, prompts, schemas, forms, describe, fixtures
lib/checks/             heard, numbers, lengths, merge
lib/commands/           parser
lib/complaints/         schema, model, rank, generalChecklist, index (catalogue)
lib/state/              reducer
lib/session/            store (IndexedDB)
lib/app/                AppContext, useWorkspace, workspace and dashboard logic, hydrate
lib/voice/, lib/hooks/  voice input modules (ADR-017)
complaints/tn/          12 route files; README.md for the review process
forms/                  4 form files
fixtures/               sample-tn-electricity.json, sample-ram-dei.json
scripts/                scrape-forms.mjs, lib/extract.mjs
locales/                en.json, hi.json, ta.json
tests/                  Vitest suites
docs/                   COMPLAINT-MODEL.md
```

## ADR-007: Docker Compose setup
**Status.** Accepted, updated 30 Nov 2026.

**Decision.**
- `Dockerfile`: multi-stage on `node:22-alpine`, Next.js `output: "standalone"`, non-root user, port 3000. The route catalogue is bundled at build; `/forms` is also copied into the image.
- `docker-compose.yml`: service `web` (build arg `NEXT_PUBLIC_SITE_URL`, baked in at build time) with `env_file: .env` marked `required: false` (needs Docker Compose 2.24 or later), a `wget` healthcheck on `http://127.0.0.1:3000/api/health`, `restart: unless-stopped`; optional `ollama` service under the `local-llm` profile with a named volume.
- `.env.example` lists `LLM_PROVIDER`, `LLM_MODEL`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `GROQ_MODEL`, `OLLAMA_MODEL`, `OLLAMA_URL`, `WISPR_API_KEY` (dormant) and `DEFAULT_UI_LANG`. Two corrections are pending in that file: `DEFAULT_UI_LANG` is not read by the code, and its comment still lists `ur`.

**Not built.** The optional `caddy` HTTPS profile from the first version. It was needed for the microphone over the LAN; with no voice (ADR-010) it is not needed.

**Acceptance check.** Clone into an empty folder, no `.env`, `docker compose up`, open `http://localhost:3000`: the landing page appears; Start leads through language and setup to the dashboard; a new complaint gets keyword route suggestions; Try the sample reaches the letter, preview and next steps. Then add a real `.env` and confirm the live path.

## ADR-008: Testing and evaluation
**Status.** Accepted, updated 30 Nov 2026.

- **Unit tests** (Vitest, about 320 cases): number normalisation, heard check, merge, lengths, command parser, read-back templates, reducer and complaint flow, complaint model, store retention, catalogue schema, keyword ranker and AI route handlers, scraper extraction, form schema, print helpers, dashboard and workspace logic, hydration, the legacy service worker, and a no-key smoke test.
- **Catalogue tests** assert that no route claims `verified: true` or `translationReviewed: true`. Flipping either requires relaxing that test for the route id in the same commit (complaints/README.md).
- **Eval set** of 20 stories with expected routes and values, and a script that reports route accuracy, field accuracy and invented facts. **Not built.** It costs real API calls, so run it after prompt changes, not on every commit.

## ADR-009: A plain website, not a PWA
**Status.** Accepted, 30 Nov 2026. Supersedes the PWA and offline parts of ADR-006 and PRD 1.0.

**Context.** The first build registered a service worker, cached the app shell and planned an offline request queue. A cached shell served stale code after updates, and an offline queue would need to replay LLM calls whose answers the user must check anyway.

**Decision.** Munshi is a normal website. No manifest, no install prompt, no offline shell, no queue. `public/sw.js` remains only so browsers that installed the old worker fetch it once: it deletes the `munshi-*` caches, unregisters itself and reloads open tabs. `ServiceWorkerCleanup` does the same from the page.

**Consequences.** Offline, the app shows a banner and refuses to send, keeping the typed text. The offline message string still promises to continue on reconnect; it must be corrected. Saved complaints in IndexedDB are still readable offline once the page is loaded.

## ADR-010: A text chat assistant beside a live form; no voice in the flow
**Status.** Accepted, 30 Nov 2026. Supersedes ADR-001 and ADR-003. **Amended by ADR-017**: the composer now has an optional microphone for input. Spoken replies, auto-send and the form-flow voice commands stay removed.

**Context.** Voice-first filling hid the evidence: values were spoken back but the user could not easily see where each came from. Citizens filing their own complaints are better served by reading and tapping.

**Decision.**
- The workspace is a chat on the left and the live letter or form on the right (stacked on phones). The user types or pastes; the composer is a plain text box. No mic button, no speech output, no debounce auto-send; sending is explicit.
- After each fill the assistant's message is built in code from the stored values: what it filled, what it changed (with the old value), length problems, and the next missing required field. Each field shows the words it came from ("From: «…»") and "Check this" when unsure.
- Corrections: tap a field and edit, confirm a field, type a correction, or use quick replies (That's right, Undo, Preview). Local commands run before any AI call.
- Screen readers: the visual log is silent; each new reply is announced once through a separate polite live region, re-keyed so identical replies are announced again.
- Voice modules stay in the repo, dormant: `lib/voice/*`, `useVoiceInput`, `useSpeech`, `/api/stt`, Flow setup strings and the retired components. Number words and commands in Urdu stay in the verification core, because spoken Hindi and Urdu share vocabulary and dictation tools may emit either.

**Consequences.** The Round 2 "input by voice" constraint (C1) is met only through dictation tools that type into the box, such as Wispr Flow. This is stated in the PRD risks and demo answers.

## ADR-011: A complaint-route catalogue built by a human-run scraper
**Status.** Accepted, 30 Nov 2026.

**Context.** Tamil Nadu complaints mostly go to portals, helplines and offices, not to one paper form. The facts that matter (channel, number, URL, documents, steps, escalation, status page) are spread across department pages. Some pages are JavaScript-only, have expired certificates or block automated readers. Hard rule 3 forbids inventing any of it.

**Decision.**
- One JSON file per route in `/complaints/tn/`, validated by `lib/complaints/schema.ts` at load and in tests. Labels are `{en, ta, hi}`. Every route records `source { url, retrievedAt, verified, notes }` and `translationReviewed`.
- Rules: https URLs only; a non-office channel must carry a URL, phone or email from the source; steps and escalation levels numbered 1..n; empty `documents` or `requiredDetails` plus an explanation in `source.notes` when the page lists none. Never invent field lists, phone numbers, URLs or documents.
- New routes start `verified: false` and `translationReviewed: false`; the UI shows the corresponding notices when a flag is false, alongside the source link and date.
- `scripts/scrape-forms.mjs` gathers evidence. It is run by a person, never by the app: https only, reads `robots.txt` first and skips disallowed paths, honours `Crawl-delay`, waits at least 2 s between requests, stops after 20 requests per run, and writes drafts only to `complaints/_draft/` (it refuses any other path). Drafts are never loaded by the app. A person writes the route file from the draft and the page.
- Today: 12 routes (10 Tamil Nadu, 2 central: CPGRAMS and the National Consumer Helpline), all retrieved 2026-11-30 and source-verified by a person; translations remain unreviewed. `general_grievance_letter` is the fallback route.

**Consequences.** Coverage is only as good as the review. Known gaps: ration (tnpds.gov.in blocked the scraper), police, e-Sevai and land routes lack official document lists; water and municipal routes cover Chennai only; TWAD Board and village panchayats are not covered. Scraping government pages raises terms-of-use questions; the scraper's limits keep load low and a person decides what is copied. `complaints/_draft/` is not yet in `.gitignore`.

## ADR-012: Route suggestion and its server checks
**Status.** Accepted, 30 Nov 2026.

**Decision.** `POST /api/suggest` takes `{ text ≤ 4000, uiLang: en | hi | ta, demo? }` and returns `{ requestId, routes ≤ 3, suggestions, source: llm | keywords | demo, understood }`.
1. Validate the request with Zod; rate-limit per IP.
2. Ask the LLM with the catalogue (`id | English title | keywords`) in the system prompt. The story is treated as data; the model must answer only with listed ids, give a short reason in the UI language, list the facts it heard, and return an empty list when unsure. Retry once on invalid output.
3. Sanitise: keep only ids that exist in the catalogue, drop duplicates, clamp confidence to 0..1, cut reasons to 160 characters, sort, keep three.
4. Floor: no routes if the top confidence is under 0.6, or the model reported fewer than 2 facts. Empty routes tell the UI to ask for more detail.
5. On no key, provider error or invalid output twice: the keyword ranker (`lib/complaints/rank.ts`). Latin keywords match whole words (a plural "s" allowed); Tamil-script keywords match as substrings. Confidence is 0.5 + 0.1 per matched keyword word, capped at 0.9. The reason lists the matched keywords. The same 0.6 floor applies.
6. The client filters route ids against the catalogue again, and the reducer ignores `ACCEPT_ROUTE` with an unknown id.

`suggestions` is the legacy form view (each route's form, deduplicated). The same ranker is exported for client use (`suggestRoutesLocally`).

**Known gap.** A single matched one-word keyword scores 0.6 and passes the floor, so the keyword path can offer a route on thin evidence. To be tightened (open action 4).

## ADR-013: Local tracking and retention
**Status.** Accepted, 30 Nov 2026. Supersedes the 24-hour auto-delete in ADR-006.

**Context.** Tracking a complaint for weeks needs the record to last. The server must still hold nothing.

**Decision.**
- A complaint is a session record in IndexedDB with optional tracking fields: `routeId, title, referenceNo, filedAt, trackStatus (draft | filed | in_progress | resolved | escalated | closed), timeline, checklist, followUpAt, onBehalfOf`. Older records are normalised on read.
- Every status change, filing, note and follow-up date is a timeline event with ids `e1, e2, …`. Status and reference numbers are typed by the user. Munshi never fetches portal status; it links to the route's official status page and copies the reference number first.
- Retention: kept until the user deletes them by default; optional 30, 90 or 365 days from last activity. Empty drafts (no story, still draft) purge after 24 hours. Purging happens when the list is read. Settings has "delete all complaints".
- The app shell saves the open complaint on every change.

**Consequences.** Data lives in one browser on one device; clearing site data loses it. No sync, no export yet.

## ADR-014: Citizen and writer modes
**Status.** Accepted, 30 Nov 2026.

**Decision.** Setup asks who is using Munshi: citizen (default when unset) or writer. Citizen mode has an optional profile (name, mobile, district, address) used to pre-fill the letter's closing. Writer mode has a writer profile (name, licence number, district) printed on page two, asks "Who is this complaint for?" (optional) per complaint, stores it as `onBehalfOf`, and adds a person filter to the dashboard. Copy changes between "you" and "the person" per mode. Mode is switchable in Settings. Pre-filled values are always marked "check this".

## ADR-015: Tamil Nadu first, central routes included
**Status.** Accepted, 30 Nov 2026. Supersedes the Uttar Pradesh scope of PRD 1.0 and ADR-004.

**Decision.** The catalogue covers Tamil Nadu first (`state: "tn"`) plus central routes usable from Tamil Nadu (`state: "in"`). Prompts tell the model it helps a citizen in Tamil Nadu. Other states are added later as `/complaints/<state>/` folders with the same schema and review process; the loader currently imports the TN folder only.

## ADR-016: UI languages are English, Hindi and Tamil
**Status.** Accepted, 30 Nov 2026. Supersedes the Urdu UI and RTL parts of PRD 1.0.

**Decision.** UI strings in `locales/en.json`, `hi.json`, `ta.json`; `uiLang` is `en | hi | ta` in every API schema. Urdu is removed from the UI, so no screen is right-to-left. Letters and forms are written in Hindi, English or Tamil (`formLang`). Hindi and Tamil strings and route labels are drafts until a native speaker reviews them.

## ADR-017: Voice input returns as an optional composer feature
**Status.** Accepted, 30 Nov 2026. Amends ADR-001 and ADR-010 (input only).

**Context.** The user asked for voice input in the complaint chat, with the Wispr Flow Voice API reached through the existing server proxy. ADR-010 had removed voice so that every value is read on screen; that reasoning still holds, so the transcript goes into the text box for review and nothing is sent automatically.

**Decision.**
- A microphone button in the composer. Click starts, click again, Esc, 60 s, or 2.5 s of silence after speech stops it (silence is measured from the input level, so only in Flow mode). The transcript is appended to the composer text with a space; typed text is never cleared; the user presses Send.
- Engine order: Wispr Flow API when `/api/health` reports `wisprApi` (record 16 kHz WAV in the browser, POST `/api/stt`, key stays in server env `WISPR_API_KEY`); else the free browser Web Speech engine if supported; else the mic is hidden with a one-line note. The active engine is always shown in a caption.
- The UI language is passed as the language hint, plus English for Hindi and Tamil. Munshi does not claim Wispr Flow supports Tamil: an upstream error shows a calm message and typing remains. The detected language is read but never switches the UI language.
- Consent: audio leaves the device in Flow mode (browser, our proxy, Wispr), so the first use shows an inline Allow / Not now step; the answer is stored as the `voiceConsent` setting (default false). Web Speech shows a one-line caption that the browser may send audio to its speech service. The privacy page says so.
- `/api/stt` gained a per-IP rate limit shared with the other routes, a 15 s upstream timeout (was 8 s; a 60 s clip needs more), and a 100-word dictionary limit (it was cut to 10). Audio and bodies are never logged.
- The listening animation (pulse ring, 24-bar level wave, timer, transcribing dots) uses transform and opacity only; reduced motion shows a steady dot and the timer.

**Consequences.** The Flow API path has not been run against the real service (no key here); the request shape matches the public Wispr REST documentation (endpoint, bearer key, `audio`, `language`, `context.dictionary_context`, `context.textbox_contents`; response `text`, `detected_language`). Tamil support in Wispr is not documented. Spoken replies (text to speech) remain out of scope.

## ADR-018: URL routes mirror the state machine
**Status.** Accepted, 30 Nov 2026.

**Context.** The app was one URL (`/`): Back left the site, refresh restarted the flow, links could not be shared, and the landing was rendered only in the browser.

**Decision.**
- Paths: `/` landing (server-rendered), `/language`, `/setup`, `/dashboard`, `/complaints/new` (listening, suggesting, choosingForm, error), `/complaints/[id]` (detail), `/complaints/[id]/checklist`, `/complaints/[id]/form` (filling, describing), `/complaints/[id]/preview` (preview, printed), `/complaints/[id]/next-steps`. Pure mapping in `lib/app/routes.ts`.
- The reducer stays the single source of truth. Outbound, a screen change pushes its path (`history.pushState`, which Next integrates with `usePathname`); setup completion and corrections replace; an in-app Back whose target is the previous entry calls `history.back()`. Transient screens share their parent's path, so they make no entries.
- Inbound (load, refresh, deep link, Back/Forward), `lib/app/useRouteSync.ts` resolves the path and dispatches `NAVIGATE {target, session?}` (or the existing `START`/`NEW_COMPLAINT`). `NAVIGATE` is legal only where the target is reachable: landing/language/setup before setup is done; after it the dashboard always, and a complaint screen only for a stored session that supports it (checklist needs a catalogue route, form and preview a form, next steps a route or form and not yet filed, the chat a not-yet-filed complaint). Ids are read from IndexedDB in the browser; a missing id goes to `/dashboard`. An illegal move is a no-op and the URL is replaced, never pushed, so URL and state cannot loop. Back/Forward pass over entries the app can no longer show.
- `app/[...slug]/page.tsx` checks only the shape of the path (unknown shapes get the branded 404) and serves the same client shell with a per-route English title and `noindex`. No cookies; the server stores and logs no ids.

**Consequences.** Back, Forward, refresh and links work. A Back across a page reload may make Next reload that entry; it then resolves like a deep link. Opening or refreshing `/` always shows the landing page, even for a returning user (`GO_LANDING`); the Start button continues to the dashboard. Deep links such as `/dashboard` still open their screen.

**Note (30 Nov 2026).** The landing is the front door even after setup: the header's Home (a real link to `/`) dispatches `GO_LANDING`, which shows the landing and keeps the session; opening or refreshing `/` and Back/Forward onto `/` do the same. Start on that landing returns to the dashboard.

---

## ADR-019: Guided questions and a form-only screen before preview
**Status.** Accepted, 30 Nov 2026.

**Context.** After the checklist the user landed in the chat beside a live form and had to type corrections. Users asked for a form-only page and a few direct questions to fill it.

**Decision.**
- New screen `questions` (`/complaints/[id]/questions`) between `checklist` and `filling`. `CHECKLIST_CONTINUE` now goes there; `QUESTIONS_DONE` goes on to `filling`; `BACK_TO_QUESTIONS` returns from the form, preview or printed screens with values and description kept. The questions use the form's existing value events (`FILL_OK`, `CORRECTION`, then `CONFIRM` when the user presses Next), so merge rules, length rules and "ok only by the user's confirmation" stay as they were. No new value event.
- Which questions (`lib/app/questions.ts`): every required non-longtext field in form order, then up to 4 optional ones; never the description. Wording is one locale template per field type plus the form's own field label; no per-field copy.
- Prefill: Settings profile (and the route's authority for the letter) as editable suggestions, stored only on Next; and one `/api/fill` call with the story when nothing is filled yet, so every server check applies; asked values come back held as unsure until confirmed. A failed call or a missing key falls back to plain questions silently.
- `filling` and `describing` render a form-only page (no chat, composer or mic) from the same Workspace hook, which stays mounted (hidden) on the checklist, questions and preview screens, so the chat and form state survive Back. The chat is now only for describing the problem and choosing a route. Step changes inside the questions are page state and add no history entries.

**Consequences.** One more screen before the form, but most answers arrive prefilled and only need confirming. The chat summary of each fill (FR-32) is no longer visible on the form screen. A choice with more than 8 options (e.g. districts) uses a select instead of radio buttons.

---

## Open actions
| # | Action | Owner | By |
|---|---|---|---|
| 1 | Verify each of the 12 routes against its official page; flip `verified` with the reviewer named in the commit | Human reviewer | Before any pilot |
| 2 | Native review of Hindi and Tamil UI strings, route labels and the general checklist; flip `translationReviewed` | Native speakers | Before any pilot |
| 3 | Confirm the free model IDs and quotas in Google AI Studio and the Groq console | Builder 1 | Before the finale |
| 4 | Tighten the keyword ranker so a single keyword does not pass the floor | Builder 1 | Before the finale |
| 5 | Complete the ration (open tnpds.gov.in by hand), police, e-Sevai and land routes; research TWAD Board and village panchayats | Human reviewer | After the finale |
| 6 | Build the 20-story eval set and script (ADR-008) | Builder 1 | Before the finale |
| 7 | Correct the offline message, landing copy and `.env.example` (`ur`, unused `DEFAULT_UI_LANG`) | Builder 2 | Before the finale |
| 8 | Visual check of the Tamil UI at 360, 768 and 1280 px, light and dark | Builder 2 | Before the finale |
| 9 | Add `complaints/_draft/` to `.gitignore` | Any | Next commit |
| 10 | Keep the free-tier privacy note in the README; use only made-up demo data | Builder 3 | Ongoing |
