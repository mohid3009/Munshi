# Munshi: architecture decision records (Round 2 and finale)

| | |
|---|---|
| Date | 28 Nov 2026 |
| Status | Proposed, for team review |
| Inputs | Round 2 FAQ (voice-first input, any stack, must run with `docker compose up`, no real keys committed, app must show its main screen with no `.env`), MUNSHI-PRD.md |

## Constraints from the Round 2 FAQ
| # | Constraint | What it forces |
|---|---|---|
| C1 | End users give input by voice | Voice must work inside the app for an evaluator, not only through software installed on our laptop |
| C2 | Working prototype, not a full product | P0 scope only (PRD section 7) |
| C3 | Any stack, but it must run with Docker Compose | One `docker compose up` brings up everything |
| C4 | No working keys provided; `.env.example` lists every variable | Every external service sits behind an env var with a placeholder |
| C5 | Starts and shows the main screen with no `.env` and no keys; keyed features may show "key not set" | Every adapter needs a no-key path, and the core journey should still be demonstrable |

---

## ADR-001: Voice input is free by default; Wispr Flow is the primary experience

**Context.** The Round 2 rules say users give input by voice and the app must run from `docker compose up` with no keys. An evaluator won't have our Flow app installed, so the app needs its own free voice path. Flow also has an official Voice API (api-docs.wisprflow.ai: base64 16 kHz WAV, up to 25 MB or 6 minutes, `language` list, `context.dictionary_context` word list), but access is approval-only (enterprise@wisprflow.ai) and its billing terms aren't clear, so we must not depend on it.

**Decision.** One `VoiceInput` interface with three adapters. The app needs no paid service for any of them:

| Adapter | Cost | Needs | How it works |
|---|---|---|---|
| **Browser Web Speech API** (`SpeechRecognition`, `hi-IN` / `en-IN` / `ur-IN`) | Free, no key | Chrome | The default in-app mic. Works for any evaluator with no setup |
| **Wispr Flow desktop or keyboard app** | Free tier, plus the Flow Pro the hackathon provides | Flow installed on the user's device | Flow types cleaned text into the focused box. This is how our team and demo work; no code beyond keeping the box focused. Flow is a tool on the user's device, not a dependency of our project |
| **Wispr Flow Voice API** (optional) | Unknown; approval-only | `WISPR_API_KEY` | Only if the organisers or Wispr give us access. The browser records, converts to 16 kHz WAV and posts to `/api/stt`, which forwards to Flow with `dictionary_context` set to scheme names, officer titles and villages. Off by default; the app never needs it |

- The mic button shows which source is active ("Browser" or "Wispr Flow"). When Flow's app is typing, the text arrives in the box like typed input.
- All adapters produce plain text in the active box. Everything downstream is identical.

**Alternatives rejected.**
- Sarvam Saaras speech-to-text: strong on Indian languages, but its free credits are small (about ₹100) and then it's paid. Removed.
- Self-hosted Whisper container: free, but a large image, slow on CPU and weaker on Hindi code-mixing. Left as a possible later add-on, not a default.

**Consequences.**
- Browser speech recognition in Chrome sends audio to Google's servers (free, but not private). Say so in the README, and use only made-up demo data.
- Hindi accuracy from the browser engine is lower than Flow's, so the read-back and confirm steps matter more. The demo laptop should use Flow's app.
- The mic needs a secure context. `http://localhost` qualifies; testing from a phone on the LAN needs HTTPS (ADR-007).
- Still worth asking the organisers whether teams get Flow API access. If yes, enable the optional adapter.

## ADR-002: Free LLMs first, behind one provider switch

**Context.** Two AI tasks: pick the right form from a short Hinglish story, and extract field values with exact source quotes. Both need reliable JSON, decent Hindi and Hinglish, and low latency. The team wants free models first.

**Decision.** One `LlmProvider` interface, chosen by `LLM_PROVIDER`. All providers return the same JSON, and our Zod schema plus server checks (heard-in-input, numbers, lengths, merge) run on every response, whichever model produced it.

| Priority | Provider | Model (set in `LLM_MODEL`) | Cost | Why |
|---|---|---|---|---|
| 1 (default) | **Google Gemini API, free tier** | A free Flash model, e.g. `gemini-3.8-flash` | Free, no card | Strong multilingual model; native JSON-schema output (`responseSchema`), so replies always parse |
| 2 (backup) | **Groq, free tier** | e.g. `qwen/qwen3.8-27b` or `openai/gpt-oss-120b` | Free, no card; about 30 requests a minute and 1,000 a day per model | Very fast responses; JSON mode. Use if Gemini's free quota runs out during rehearsals |
| 3 (optional, no key) | **Ollama in Docker** (`--profile local-llm`) | A small open-weight model such as Gemma | Free, fully offline | Works with no key and no internet; slower on CPU and weaker on Hindi. Only for an offline demo or evaluators who want the live path without keys |

- Settings for providers 1 and 2: JSON schema or JSON mode on, lowest supported temperature, `maxOutputTokens` around 1,500 for fill and 300 for suggest.
- The same system prompt and forms catalogue go first in every call, so any provider that caches prompts reuses them.
- If the provider returns invalid JSON, retry once, then fall to the next configured provider, then show the typed error (PRD ER-11, ER-12).
- **Check the exact free model IDs in Google AI Studio and the Groq console before building.** Free model lists change often, and the IDs above are from today's docs pages.

**Privacy rule (important).** Google's pricing page says content sent on the Gemini **free tier is used to improve Google's products**. That's fine for the hackathon with made-up demo data like Ram Dei. It is **not** fine for real villagers' names, Aadhaar or mobile numbers. Before any pilot with real people, use the local Ollama path (free, nothing leaves the machine) or get a data-protection review first. Put this in the README.

**No key.** With no key for the chosen provider, both routes return `{ "error": "key_not_set" }`. The UI shows "AI key not set. Try the sample." (ADR-005).

**Alternatives rejected.**
- Sarvam's own LLMs: only about ₹100 of free credits, then paid. Removed.
- Claude and any other paid API: removed from the project. If the team later gets credits, a new provider file can be added without touching the rest.

## ADR-003: Read-back uses browser speech synthesis only

**Decision.**
- `speechSynthesis` in the UI language. Free, no key, no latency.
- No paid text-to-speech. If no Hindi or Urdu voice exists in the browser, show replies as text and say so once (PRD ER-8).
- Numbers are always spoken digit by digit, built in code, never by the model.
- Check the demo laptop's Chrome for a Hindi voice early. On Windows, install the Hindi language pack's speech voice if it's missing.

## ADR-004: Forms are versioned data files with recorded sources

**Context.** The demo's credibility depends on real forms. What I found:

| Form | Official source | What we know | Gap |
|---|---|---|---|
| **Jansunwai (IGRS) grievance**, used for a stopped pension | [jansunwai.up.nic.in](https://jansunwai.up.nic.in), run from the Chief Minister's Office | Registration starts with a mobile number and OTP. It collects mobile, email, district and department, plus a description of the problem | The full field list sits behind the OTP step. A teammate must register with their own number and record every field and its order |
| **Ration card correction** | [fcs.up.gov.in](https://fcs.up.gov.in), "Download Forms" and the modification service; [NFSA UP page](https://nfsa.gov.in/State/UP) | Corrections cover name, date of birth, address and members, with supporting documents | Download the official correction (संशोधन) form PDF and transcribe its fields |
| **Electricity bill revision** | UPPCL discoms, for example [PVVNL's "How to register Bill Revision Complaint"](https://pvvnl.org/uploads/How-to-register-Bill-Revision-Complaint.pdf); helpline 1912 | Online complaints collect district, consumer name, mobile and account number. Bill revision needs the account number, billing month and a copy of the disputed bill | Confirm the field order against the PVVNL guide and the discom portal |
| **Stopped old-age pension (alternative route)** | UP Social Welfare department pension portal | Not researched yet | Check whether a dedicated grievance form exists. If it does, it may beat Jansunwai for this case |

**Decision.**
- One JSON file per form in `/forms`. Each file adds a `source` block: `{ "url", "retrievedOn", "version", "verified": true | false }`.
- The UI shows a small "Verified against official form" or "Modelled on official form" badge from that flag. We never imply a match we haven't checked.
- **Portal forms get two outputs.** Jansunwai is filed online, so Munshi prints a *portal entry sheet* (the portal's fields in its order, ready to type or read out at a CSC) plus a paper application for the tehsil. Paper forms get the replica only.
- A schema test fails the build if any form file is missing `source`, required fields, or field types.

**Consequences.** Field verification is a named task with an owner (Builder 3) and a deadline of 1 Dec.

## ADR-005: Every feature degrades gracefully without keys

**Decision.** `GET /api/health` returns which keys are present: `{ llm: bool, llmProvider: string, wisprApi: bool }`. The UI reads it on load.

| Feature | Key set | No key |
|---|---|---|
| Main screen, language picker, setup | Works | Works (C5) |
| Voice input | Browser Web Speech (always), Flow app typing, optional Flow API | Same: nothing here needs a key |
| Form suggestion and filling | Gemini free tier (or the configured provider) | "AI key not set" banner, plus a **Try the sample** button |
| Try the sample | Live AI | Replays recorded responses for the scripted Ram Dei story (the PRD's demo mode), clearly labelled "Sample" |
| Read-back voice | Browser | Browser, or text only |
| Preview and print | Works | Works |

An evaluator with no keys can still open the app, speak to it, watch the sample journey, and print a form. With keys, the same screens run live.

## ADR-006: Architecture and runtime

**Decision.** One Next.js app (TypeScript, App Router) serving both the PWA and the API routes, in one container.

**Design.** UI, logo, tokens, icons (Phosphor), fonts and motion follow [DESIGN.md](DESIGN.md); Tailwind is configured from its tokens. Logo assets live in `brand/`.

```
Browser (PWA)
  ├─ Language picker, setup, workspace, preview (React)
  ├─ VoiceInput: Web Speech | Flow app typing | optional Flow API (via /api/stt)
  ├─ Command parser (local: haan, nahi, print karo, naya …)
  ├─ Session store (IndexedDB)
  └─ Read-back (speechSynthesis)
                     │ JSON
                     ▼
Next.js route handlers (same container)
  ├─ /api/health
  ├─ /api/suggest ─► LlmProvider (Gemini free tier by default)
  ├─ /api/fill ────► LlmProvider (Gemini free tier by default) ─► server checks
  │                   (heard-in-input, number normalisation, length, merge, Zod)
  ├─ /api/stt (optional proxy to the Flow API, key-gated)
  └─ /forms/*.json (read at startup, schema-checked)
```

- Server is stateless. It never logs request bodies. Villager data lives only in the browser's IndexedDB and auto-deletes after 24 hours.
- Keys exist only in server environment variables, never in the client bundle.
- Upstream calls have an 8 s timeout and one retry for invalid JSON, then return a typed error (PRD ER-11, ER-12).
- Repo layout:

```
munshi/
  app/                 pages and API route handlers
  lib/voice/           webSpeech.ts, flowApp.ts, flowApi.ts (optional)
  lib/ai/              providers/{gemini,groq,ollama}.ts, suggest.ts, fill.ts, schemas.ts, prompts.ts
  lib/checks/          heard.ts, numbers.ts, merge.ts
  forms/               jansunwai_complaint.json, ration_card_correction.json, electricity_bill_revision.json
  fixtures/            sample-ram-dei.json (recorded responses for Try the sample)
  locales/             hi.json, en.json, ur.json
  tests/               checks.test.ts, forms.schema.test.ts, eval/
  Dockerfile
  compose.yaml
  .env.example
  README.md
```

## ADR-007: Docker Compose setup

**Decision.**
- `Dockerfile`: multi-stage build on `node:22-alpine`, Next.js `output: "standalone"`, runs as a non-root user, exposes port 3000.
- `compose.yaml`: one service, optional env file, healthcheck.

```yaml
services:
  web:
    build: .
    ports:
      - "3000:3000"
    env_file:
      - path: .env
        required: false      # app must start with no .env (C5)
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:3000/api/health"]
      interval: 10s
      timeout: 3s
      retries: 5
    restart: unless-stopped

  ollama:                    # optional: docker compose --profile local-llm up
    image: ollama/ollama
    profiles: ["local-llm"]
    volumes:
      - ollama:/root/.ollama

volumes:
  ollama:
```

- `required: false` on `env_file` needs Docker Compose 2.24 or later. State that in the README.
- `.env.example`:

```dotenv
# LLM for form suggestion and filling (ADR-002): gemini | groq | ollama (all free)
LLM_PROVIDER=gemini
LLM_MODEL=gemini-3.8-flash
GEMINI_API_KEY=your-gemini-key-here
GROQ_API_KEY=your-groq-key-here
OLLAMA_URL=http://ollama:11434

# Optional: Wispr Flow Voice API, approval required (ADR-001). Leave unset to skip.
WISPR_API_KEY=your-wispr-key-here

# Default UI language: hi, en or ur
DEFAULT_UI_LANG=hi
```

- Phone testing over the LAN needs HTTPS for the microphone. Add an optional `caddy` service under a `https` profile (`docker compose --profile https up`) with a local certificate. It's not needed for the default localhost run.

**Acceptance check before submitting.** Clone fresh into an empty folder, with no `.env`, then run `docker compose up`. Open `http://localhost:3000` and confirm:
1. The language picker appears.
2. The browser mic works.
3. "AI key not set" shows.
4. Try the sample runs to a printed form.

Then add a real `.env` and confirm the live path works.

## ADR-008: Testing and evaluation

- **Unit tests** (Vitest) for the parts that must never be wrong: number words to digits, the heard-in-input check, merge rules, length checks, command parser.
- **Form schema test** across `/forms`.
- **Eval set** of 20 dictations (PRD section 15) as JSON, with a script that calls `/api/suggest` and `/api/fill` and reports form accuracy, field accuracy and invented facts. It costs real API spend, so run it after each prompt change, not on every commit.
- **No-key smoke test:** a script runs the container with no `.env` and checks that `/` and `/api/health` respond.

---

## Open actions
| # | Action | Owner | By |
|---|---|---|---|
| 1 | Ask organisers whether teams get Wispr Flow API access (optional, not required) | Any | Today |
| 2 | Register on Jansunwai and record every field and its order | Builder 3 | 1 Dec |
| 3 | Download the UP ration card correction form PDF and transcribe it | Builder 3 | 1 Dec |
| 4 | Confirm UPPCL bill-revision fields from the PVVNL guide | Builder 3 | 1 Dec |
| 5 | Check the Social Welfare pension portal for a grievance form | Builder 3 | 1 Dec |
| 6 | Check the demo laptop's Chrome has a Hindi speech voice and Web Speech works with hi-IN | Builder 1 | 1 Dec |
| 7 | Get free Gemini and Groq keys; confirm exact free model IDs in AI Studio and the Groq console | Builder 1 | Today |
| 9 | Add the free-tier privacy note to the README; use only made-up demo data | Builder 3 | 1 Dec |
| 8 | Record the fixtures for Try the sample once the live path works | Builder 1 | 7 Dec |
