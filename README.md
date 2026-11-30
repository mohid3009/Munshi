# Munshi

A free website that helps a person in Tamil Nadu raise a government complaint: it suggests the right office, lists what to bring, drafts the complaint letter, and tracks the outcome on the user's own device.

![Munshi landing page: "The right office for your complaint, without the runaround."](docs/screenshots/01-landing-hero.jpg)

Munshi is a Next.js website. The user describes a problem in their own words (typed, or dictated into the message box). Munshi suggests up to three complaint routes from a catalogue of official channels, shows what to have ready, asks a few questions, and produces an editable letter to print or copy. It never files anything and never checks a portal for the user.

## Contents

- [Who it is for](#who-it-is-for)
- [Why it was developed](#why-it-was-developed)
- [What it does](#what-it-does)
- [Screenshots](#screenshots)
- [How it works](#how-it-works)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Run with Docker](#run-with-docker)
- [Deploy](#deploy)
- [Data, privacy and accuracy](#data-privacy-and-accuracy)
- [Project structure and tech stack](#project-structure-and-tech-stack)
- [Testing](#testing)
- [Contributing](#contributing)
- [Roadmap](#roadmap)
- [Licence](#licence)
- [Acknowledgements](#acknowledgements)

## Who it is for

**Citizens, starting with Tamil Nadu.** The PRD's primary persona (fictional) is Meena, 38, who lives in Tambaram, reads Tamil and some English, and uses an Android phone. Her area has had no electricity for two days and the local office line is engaged. She needs the right number or portal, what to say, and a record of what she filed and when.

**People who help others file.** The secondary persona (fictional) is a licensed petition writer outside a taluk office who files for several people a day. Writer mode gives them the right route quickly, a printout carrying their name and licence number, and a list of complaints grouped by the person they filed for.

## Why it was developed

The problem, as the PRD states it:

- A citizen whose electricity is out, whose ration was short, whose pension stopped or whose street is flooded must find the right office or portal, give the right details, and follow up.
- Departments publish their channels on many separate pages. Many are hard to find, JavaScript-only, or blocked to automated readers.
- People can describe the problem but often cannot pick the route, write it formally, or remember to follow up. A wrong route or a missing document means another trip.

What Munshi does about it: it maps a plain-language description to a route from a catalogue built from official pages, says what to bring, drafts the letter, explains where to go and how to escalate, and keeps a local record so the follow-up is not forgotten.

Origin: the repository documents list the project as an entry in the Scaler x Wispr "India Runs on Voice" event, Track 01 Civic services (PRD header, "Round 3 finale, on campus, 13 Dec 2026"). The ADR also records constraints taken from that event's Round 2 FAQ (any stack, must run with `docker compose up`, no real keys committed, main screen with no `.env`).

Design principles:

- **Never invent facts.** Every filled value must trace to words the user wrote. Server-side checks (ADR-002, ADR-012) reject or flag anything else.
- **Official sources, cited.** Each route shows its source URL and retrieval date; source information is marked verified after human review.
- **Data stays on the device.** Complaints live in the browser's IndexedDB. The server stores nothing.
- **Free to run.** Gemini or Groq free tier, or a local Ollama model; browser speech; no paid service or SDK.

## What it does

Status is taken from the PRD requirement tables (version 2.0, 30 Nov 2026).

| Feature | Status |
|---|---|
| Describe the problem by typing | Built |
| Voice input in the message box (Wispr Flow API with a key, otherwise browser speech); transcript is added for review and never auto-sent | Partial: tested with fakes; the Wispr Flow path is untested against the real service, and Tamil support in Wispr is not documented |
| Up to three suggested routes with a reason and a plain confidence phrase (AI, or keyword matching without a key) | Built. Known gap: one matched keyword can pass the confidence floor |
| Checklist of details and documents: official items where the route lists them, otherwise items labelled "General guidance, not an official list" | Built |
| A few guided questions, one at a time, prefilled only from the user's own words or profile and confirmed by the user | Built |
| Editable complaint letter (form), with the source words shown beside each value and "Check this" on unsure ones | Built. Letters are Hindi, English or Tamil; the Tamil letter text is a draft awaiting a fluent reviewer |
| Print preview, A4 print stylesheet, save as PDF through the browser | Built |
| Next steps: where to go, how, expected time, escalation, how to track, source and date; copy letter, copy or call numbers | Built |
| Local dashboard: status counts, search, filters, status, reference number, timeline, notes, follow-up dates | Built |
| English, Hindi and Tamil interface | Built; Hindi and Tamil strings are unreviewed drafts |
| Writer mode: "on behalf of" per complaint, filter by person, writer block on the printout | Built |
| Portal entry sheet for online-only routes | Planned |
| Offline use or queue | Not supported (offline banner only) |
| Automatic status from any portal, alerts, accounts, sync | Not built, by design |

## Screenshots

All screenshots use made-up demo data and the built-in "Try the sample" story (a made-up Tamil Nadu electricity complaint). They were captured from the development server, so route reasons in the sample are recorded fixtures.

| | |
|---|---|
| ![Earlier landing page screenshot, captured before the routes were verified](docs/screenshots/02-landing-sections.jpg) | ![Dashboard with three made-up complaints and status counts](docs/screenshots/03-dashboard.jpg) |
| Earlier coverage screenshot, captured before the route review. | My complaints: status counts, search and three demo complaints. |
| ![Chat with the sample story and three suggested routes](docs/screenshots/04-describe-routes.jpg) | ![Checklist with three of six items ticked and a general guidance label](docs/screenshots/05-checklist.jpg) |
| Describe the problem; Munshi suggests routes with reasons. | Checklist, labelled as general guidance where the route lists no official items. |
| ![Guided question 2 of 4 with the source words shown](docs/screenshots/06-questions.jpg) | ![Complaint letter with filled fields and source words](docs/screenshots/07-form.jpg) |
| One question at a time, with the words each answer was read from. | The letter, each value editable and showing where it came from. |
| ![Next steps: where to go, how to do it, how to use the letter](docs/screenshots/08-next-steps.jpg) | ![Dashboard in Tamil](docs/screenshots/12-tamil-ui.jpg) |
| Next steps from the route data: portal, helpline, steps. | The same dashboard in the Tamil interface. |

Tracking a filed complaint (status, reference number, follow-up date, notes and timeline):

![Complaint tracking view with status, follow-up date and timeline](docs/screenshots/09-tracking.jpg)

Phone width (390 px):

| | |
|---|---|
| ![Mobile landing page](docs/screenshots/10-mobile-landing.jpg) | ![Mobile checklist](docs/screenshots/11-mobile-checklist.jpg) |

## How it works

1. Open the site and choose English, Hindi or Tamil.
2. Choose "I am filing my own complaint" or "I help others file"; add an optional profile.
3. From the dashboard, start a new complaint and describe the problem.
4. Pick one of up to three suggested routes (or "None of these" for the general grievance letter).
5. Tick the checklist of details and documents.
6. Answer a few questions, one at a time.
7. Check the letter or form, preview it, and print or save as PDF.
8. Read the next steps: where to go, how, escalation, tracking.
9. Mark the complaint as filed (optionally with a reference number) and track it on the dashboard.

```mermaid
flowchart LR
  A[Landing] --> B[Language and setup]
  B --> C[Dashboard]
  C --> D[Describe]
  D --> E[Routes]
  E --> F[Checklist]
  F --> G[Questions]
  G --> H[Form or letter]
  H --> I[Preview]
  I --> J[Next steps]
  J --> K[Filed]
  K --> L[Tracking]
  L --> C
```

URL map (from `lib/app/routes.ts` and `docs/COMPLAINT-MODEL.md`). Complaint ids are local to the device that stored them.

| Path | Screen |
|---|---|
| `/` | Landing |
| `/language`, `/setup` | Language picker, setup |
| `/dashboard` | My complaints |
| `/complaints/new` | Describe and choose a route |
| `/complaints/[id]` | Complaint view and tracking |
| `/complaints/[id]/checklist` | Checklist |
| `/complaints/[id]/questions` | Guided questions |
| `/complaints/[id]/form` | Letter or form |
| `/complaints/[id]/preview` | Print preview |
| `/complaints/[id]/next-steps` | Next steps and mark as filed |
| `/privacy`, `/terms` | Legal pages |
| `/api/health`, `/api/suggest`, `/api/fill`, `/api/stt` | API routes |

## Quick start

Prerequisites: Node.js 22 or newer and npm. The Dockerfile uses Node 22; the commands below were run on Node 26.13.1. The minimum Node version for Next.js 16.4.6 was not checked here.

```bash
npm ci
npm run dev
```

Open http://localhost:3000. No `.env` is needed.

Without any key, the app starts, suggests routes by keyword matching (English, Tanglish, Tamil script, Hindi and Hinglish), and "Try the sample" (or `?demo=1`) replays a recorded sample. Without a key, AI route suggestions and AI prefilling of the letter do not work; the guided questions are asked plain and letter fields can be typed by hand. Voice input uses the browser's speech engine where the browser has one.

| Script | What it does |
|---|---|
| `npm run dev` | Development server on port 3000 |
| `npm run build` | Production build (standalone output) |
| `npm start` | Serve the production build |
| `npm test` | `vitest run` |
| `npm run lint` | `tsc --noEmit` (type check only; no ESLint is configured) |
| `node scripts/scrape-forms.mjs <https-url> [...] [--out complaints/_draft/<name>.json]` | Gather evidence for a route, run by a person (see [Contributing](#contributing)) |

## Configuration

Copy `.env.example` to `.env` and edit. Variables the code reads (`grep process.env` over `app/` and `lib/`):

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `LLM_PROVIDER` | No | `gemini` | `gemini`, `groq` or `ollama` |
| `LLM_MODEL` | No | `gemini-3.8-flash` | Gemini model id (read by the Gemini provider only) |
| `GEMINI_API_KEY` | For Gemini AI | none | Google AI Studio key |
| `GROQ_API_KEY` | For Groq AI | none | Groq key |
| `GROQ_MODEL` | No | `openai/gpt-oss-120b` | Groq model id |
| `OLLAMA_URL` | For Ollama | none | Base URL of an Ollama server; Ollama counts as configured when this is set |
| `OLLAMA_MODEL` | No | `gemma3:4b` | Ollama model |
| `WISPR_API_KEY` | No | none | Enables the Wispr Flow voice engine; needs approval from Wispr. Without it the browser speech engine is used |
| `NEXT_PUBLIC_SITE_URL` | No | `http://localhost:3000` (`https://munshi-main.vercel.app` in `.env.example` and `docker-compose.yml`) | Public site URL for metadata. Read at build time (see [Deploy](#deploy)) |

Notes:

- No `.env` is needed: the app starts and shows its main screen with no keys. A feature that needs a key shows a "key not set" message (the chat banner, and `key_not_set` from the API).
- `.env.example` holds placeholders such as `your-gemini-key-here`. Copying it to `.env` unedited is safe: a placeholder value (`your-…`, `<…>`, `changeme`) counts as "not set". The Ollama URL is commented out for the same reason; uncomment it only when an Ollama server is running.
- Free keys: Gemini at https://aistudio.google.com/apikey, Groq at https://console.groq.com/keys (both pages responded when checked). Ollama: https://ollama.com/download. Confirm current free-tier limits and model ids yourself; this is an open action in the ADR.
- Keys are read on the server only and are never sent to the browser or committed.
- The microphone needs HTTPS. `localhost` is exempt.

## Run with Docker

```bash
docker compose up
```

`docker-compose.yml` builds the image from the `Dockerfile` (Node 22 alpine, standalone Next.js output), publishes port 3000, passes `NEXT_PUBLIC_SITE_URL` to the build (default `https://munshi-main.vercel.app`; override it in `.env`), reads `.env` if it exists (it is optional), and runs a health check against `http://127.0.0.1:3000/api/health` every 10 seconds. `/api/health` returns `{"llm": bool, "llmProvider": "...", "wisprApi": bool}`; it never echoes key values.

An optional local model service is defined under the `local-llm` profile:

```bash
docker compose --profile local-llm up
```

This starts an `ollama/ollama` container only; it does not pull a model or switch the app to it. Set `LLM_PROVIDER=ollama` and `OLLAMA_URL=http://ollama:11434` in `.env`, and pull the model into the container (for example `docker compose exec ollama ollama pull gemma3:4b`). These Ollama steps are not tested here.

The image was built from the `Dockerfile` and run with no `.env` (on port 3100, because 3000 was taken by a dev server). `/` returned the landing page, `/privacy` and `/dashboard` returned 200, an unknown path returned 404, and the container's `wget` health check passed. The Ollama profile was not run.

## Deploy

**Vercel (not tested here).** Import the repository as a Next.js project. Set the environment variables from the table above before the first build, because `NEXT_PUBLIC_SITE_URL` is baked in at build time. After deploying, open `/api/health` and check that `llm` is `true`. The rate limiter is in memory (20 requests per minute per IP), so on serverless hosting each instance has its own counter.

**Self-hosting.** Run the container (or `npm run build && npm start`) behind an HTTPS reverse proxy such as Caddy, so the microphone works. The same per-instance rate limit applies.

**Site URL.** `NEXT_PUBLIC_SITE_URL` sets the canonical and share-image URLs and is baked in when the app is built. The Vercel project in this repository's deployment uses `https://munshi-main.vercel.app`; set the same value in the Vercel project's environment variables and redeploy after changing it. The `Dockerfile` accepts it as a build argument (default `http://localhost:3000`), and `docker-compose.yml` passes it from `.env`, falling back to `https://munshi-main.vercel.app`. For a plain `docker build`:

```bash
docker build --build-arg NEXT_PUBLIC_SITE_URL=https://your-domain.example -t munshi .
```

## Data, privacy and accuracy

- **On the device.** Complaints and settings are stored only in the browser's IndexedDB. The server stores nothing and never logs request bodies.
- **Retention.** Complaints are kept until the user deletes them. Settings offer an optional retention of 30, 90 or 365 days from last activity, and "delete all". Empty drafts are purged after 24 hours.
- **Free AI services.** When Munshi suggests a route or fills a letter, the text goes to the configured free AI service. Free tiers may train on submitted content, so do not enter real personal details in demos. The Ollama option keeps text on your own machine.
- **Official sources, reviewed.** Every route in `complaints/tn/` cites its source URL and retrieval date. All 12 have `verified: true` after human review; `translationReviewed` remains false. Some official pages do not list details or documents, so the checklist shows general guidance and says so. The 12 routes:
  1. CM Helpline (Mudhalvarin Mugavari)
  2. Electricity complaint (Minnagam)
  3. Chennai Metrowater complaint (water supply and sewerage)
  4. Greater Chennai Corporation grievance
  5. Police complaint online (TN Police Citizen Portal)
  6. Revenue certificates through e-Sevai
  7. Land records: Patta, Chitta and patta transfer
  8. Social security pension
  9. Ration card and ration shop (PDS) complaint
  10. National Consumer Helpline (1915)
  11. CPGRAMS: central government grievance portal
  12. General grievance letter (Munshi's own template)
- **Translations.** Hindi and Tamil strings and route labels are drafts that need review by a fluent speaker.
- **Not a government service.** Munshi is not run by or affiliated with any government body and gives no legal advice.

Known limitations (PRD section 16): the ration route is thin because the portal blocked the scraper; TWAD Board and village panchayats are not covered, and the water and municipal routes are Chennai only; the keyword fallback is lenient; there is no offline queue, and the offline message still promises one; Tamil letter and form labels are unreviewed drafts (the UP demo forms fall back to English where they have no Tamil, including all district names); the Tamil UI and the 768 px layout have not been visually verified; no automatic status. The route catalogue is not a substitute for checking the official page.

## Project structure and tech stack

```
app/            Next.js App Router: pages, API routes (api/), components, CSS, fonts
complaints/tn/  One JSON file per complaint route, plus README on gathering and review
forms/          Form definitions (including the fallback letter)
fixtures/       Recorded sample responses for "Try the sample"
lib/            ai/, checks/, commands/, complaints/, session/, state/, voice/, print/, http/
locales/        en.json, hi.json, ta.json
scripts/        scrape-forms.mjs (human-run route evidence scraper)
tests/          Vitest suites
docs/           COMPLAINT-MODEL.md, landing-outline.md, screenshots/
```

Specs: [MUNSHI-PRD.md](MUNSHI-PRD.md) (what), [MUNSHI-ADR.md](MUNSHI-ADR.md) (how), [DESIGN.md](DESIGN.md) (look and feel, "charcoal and sand").

Stack (from `package.json`): Next.js 16.4.6 (App Router), React 19.3, TypeScript 7, Tailwind CSS 4, Zod 4, idb-keyval 6, Phosphor icons (`@phosphor-icons/react` 2), Vitest 5.

## Testing

```bash
npm test
```

Last run while writing this README: 26 test files, 652 tests, all passed. `npm run lint` (`tsc --noEmit`) also passed. The PRD notes that the 20-story evaluation set for route accuracy is planned and does not exist yet.

## Contributing

Read [AGENTS.md](AGENTS.md) first. Two rules matter most: free services only with no real keys in the repository, and never weaken the server-side checks that stop invented facts. Ask before adding a dependency or changing an ADR decision.

**Add or verify a route** (full process in [complaints/README.md](complaints/README.md)):

1. Gather evidence: `node scripts/scrape-forms.mjs <https-url> --out complaints/_draft/<name>.json`. It reads `robots.txt`, waits at least 2 seconds between requests, stops after 20 requests, and writes drafts only. `complaints/_draft/` is not in `.gitignore` yet; add it or do not commit drafts.
2. Open the official page yourself and copy a phone, email or URL only if the page labels it for this purpose. Paraphrase; the URL is the citation.
3. Fill the JSON in `complaints/tn/` (schema: `lib/complaints/schema.ts`), add it to the import list in `lib/complaints/index.ts`, and run `npm test`.
4. Set `source.verified: true` only after a person has checked every channel, number, step and document against the official page on a stated date. The same applies to `translationReviewed`.

**Add or change a language string.** Add the key to all three of `locales/en.json`, `locales/hi.json` and `locales/ta.json`; `tests/locale.keys.test.ts` checks that the keys match.

## Roadmap

From the PRD open items and "possible later" list:

- A person verifies each route against its official page; native speakers review Hindi and Tamil.
- Tighten the keyword ranker so one keyword is not enough.
- Complete the ration, police, e-Sevai and land routes from official pages; research TWAD Board and village panchayats.
- Build the 20-story evaluation set and script.
- Fix the offline message and align the landing copy with the product.
- Visual check of the Tamil UI at 360, 768 and 1280 px, light and dark.
- Possibly: a reviewed Tamil letter, portal entry sheets, more states, reminders the user opts into, OCR of documents.

## Licence

No licence chosen yet. There is no `LICENSE` file in the repository, so by default all rights are reserved. Add one before inviting reuse.

## Acknowledgements

Fonts are self-hosted in `app/fonts/` under the SIL Open Font License 1.1, sourced from Google Fonts: Manrope (latin), Noto Sans Devanagari and Noto Sans Tamil. Icons are Phosphor Icons. Route information is drawn from the official Tamil Nadu and central government pages cited in each route file.
