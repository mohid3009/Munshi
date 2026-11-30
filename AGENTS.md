# AGENTS.md: how Claude builds Munshi

Read this first. Specs: [MUNSHI-PRD.md](MUNSHI-PRD.md) (what), [MUNSHI-ADR.md](MUNSHI-ADR.md) (how), [DESIGN.md](DESIGN.md) (look and feel). If they disagree: DESIGN.md wins on visuals, ADR on tech, PRD on behaviour.

If this file is used as `CLAUDE.md`, copy it or add `@AGENTS.md` inside `CLAUDE.md`.

## Hard rules (never relax)
1. **Free only.** Gemini/Groq free tier or local Ollama; browser speech; no paid service, no paid SDK.
2. **No real keys in the repo.** Only `.env.example` with placeholders. `docker compose up` must start and show the main screen with no `.env`.
3. **Never invent facts in a form.** Server-side checks in ADR-002 are the safety core; do not weaken them to make a test pass.
4. **Demo data is made up.** Free tiers may train on content.
5. **DESIGN.md anti-slop list is binding:** no gradients, no purple, no card-in-card, one icon set (Phosphor Regular), tokens only.
6. Confirm with the user before: adding a dependency, changing a decision in the ADR, deleting files, anything outward-facing (pushing, publishing, sending).

## Operating model: orchestrator + subagents
The main session is the **orchestrator**. It plans, dispatches, integrates, and verifies. It does not write bulk code itself.

Loop for every work package (WP):
1. **Brief:** write a self-contained prompt (goal, files to touch, spec section links, acceptance test, what *not* to do, return format). A subagent starts cold and re-reads nothing you do not name.
2. **Dispatch** to the cheapest tier that can do it (table below). Independent WPs run in parallel in one message; dependent ones run in order.
3. **Review the result**, not the transcript: ask for ≤150 words (files changed, tests run, open issues). Check the diff and run the tests yourself.
4. **Gate:** tests pass, then review subagent (see §4), then merge into the main tree.
5. **Escalate** only on failure: same task, next tier up, with the failure output. Max 2 retries per tier, then stop and ask the user.

Token rules:
- Pass file paths and line ranges, never paste whole files into briefs.
- Subagents return summaries, not file contents. Orchestrator context holds decisions, not code.
- One WP, one subagent, one concern. Do not give a cheap agent an ambiguous task.
- Use `Explore`/haiku for search; do not read large files in the orchestrator.
- Do not re-verify what a passing test already proves.
- Link spec sections in briefs; do not paste them.

## 1. Model and effort tiers
Set the model through the Agent tool's `model`; set effort in the subagent definition (`.claude/agents/<name>.md` frontmatter) or the session effort setting. Model names change; use whatever the current haiku/sonnet/opus/fable aliases map to.

| Tier | Model | Effort | Use for |
|---|---|---|---|
| T0 mechanical | haiku | low | file search, renames, formatting, copying fixtures, checking icon names exist, translation string plumbing, README/env boilerplate |
| T1 standard build | sonnet | low–medium | scaffolding, components, routes, config, Docker, PWA, styling from tokens, most tests |
| T2 careful | sonnet | high | provider adapters, voice adapters, i18n/RTL, print stylesheet, a11y fixes, debugging a failing test |
| T3 critical | opus | medium–high | the verification core (heard-substring, number normaliser, merge, command parser), prompt/schema design, final review of safety paths |
| T4 judgment | fable or opus | high | cross-document consistency, architecture changes, anything the user asked to be rethought. Rare; at most once per milestone. |

Rules: start at the tier in the WP table; go up one tier only after a real failure; go down for a follow-up that is purely mechanical. The orchestrator runs at medium effort; raise it only to plan a milestone or resolve a conflict between specs.

## 2. Work packages
Dependencies: WP1 → (WP2, WP3, WP4) → WP5 → WP6 → WP7 → WP8. WP2/WP3/WP4 run in parallel.

| WP | Task | Tier | Skills / agents | Done when |
|---|---|---|---|---|
| WP0 | Verify open actions: free model IDs, Chrome Hindi voice, form fields from official sources | human | none | ADR open actions updated (the user does this; do not guess) |
| WP1 | Scaffold: Next.js + TS + Tailwind, Dockerfile, `compose.yaml`, `.env.example`, healthcheck `/api/health` | T1 | `superpowers:writing-plans`, `ecc:build-error-resolver` | `docker compose up` shows the main screen with no `.env` |
| WP2 | Design foundation: tokens → Tailwind config, self-hosted fonts, Phosphor imports, logo + icons + manifest, base components (Button, Input, Chip, Banner, Sheet) | T1 | `frontend-design-direction`, `design-system` (audit mode), `ecc:a11y-architect` | Component gallery matches DESIGN.md at 360/768/1280, light and dark, LTR and RTL |
| WP3 | Verification core in `lib/` (normalise numbers, heard check, merge, validators, command parser, read-back templates) | T3, tests first | `superpowers:test-driven-development`, `ecc:tdd-guide` | Unit tests cover ADR-008; every invented-fact case is blocked |
| WP4 | Forms as data: `/forms/*.json` + Zod schema + source badge, three demo forms + fallback letter | T1 | `ecc:typescript-reviewer` | Form schema test passes; fields marked unverified until WP0 is done |
| WP5 | LLM providers (gemini, groq, ollama), `/api/suggest`, `/api/fill`, retry/fallback, fixtures and "Try the sample" | T2 | `superpowers:test-driven-development`, `ecc:security-reviewer` | Works with fixtures offline; no-key smoke test passes; no body logging |
| WP6 | Voice adapters (Web Speech, Flow-app text box, optional Flow API), speechSynthesis read-back | T2 | `ecc:react-reviewer` | Debounce 1500 ms; degrades to text with no voice |
| WP7 | Screens: language, listen, suggest, fill, check, print preview + print stylesheet, settings; IndexedDB sessions with 24 h expiry; service worker | T2 for print/i18n/PWA, T1 for the rest | `frontend-design-direction`, `ecc:a11y-architect`, `ecc:e2e-runner` | PRD journey runs end to end on the sample; print output matches the form replica |
| WP8 | Hardening: a11y audit, security review, eval of 20 dictations, README + privacy note, demo recording checklist | T2 audit, T3 review | `ecc:security-reviewer`, `ecc:code-reviewer`, `ecc:doc-updater`, `superpowers:verification-before-completion` | All gates in §4 green |

## 3. Skills: when to load which
Load a skill in the subagent that needs it, not in the orchestrator "just in case".
- Planning a WP or milestone: `superpowers:brainstorming` (only if the request is new), `superpowers:writing-plans`.
- Dispatching parallel work: `superpowers:subagent-driven-development` and `superpowers:dispatching-parallel-agents`, if installed.
- Writing logic: `superpowers:test-driven-development` (the verification core and providers always).
- UI work: `frontend-design-direction` for direction, `design-system` for token consistency and the slop check, `ecc:a11y-architect` for contrast, focus, RTL and reduced motion.
- Failing build or tests: `ecc:build-error-resolver` (build), `superpowers:systematic-debugging` (logic). Read the error before changing anything.
- Before claiming done: `superpowers:verification-before-completion`.
- A skill named here that is not installed: say so and use the closest installed one; do not invent its behaviour.

## 4. Quality gates (every WP, in this order)
1. **Tests:** unit tests for the WP pass; run them yourself.
2. **Reviewer subagent** (fresh context, never the author): `ecc:code-reviewer`; add `ecc:typescript-reviewer` for TS, `ecc:react-reviewer` for components, `ecc:security-reviewer` for anything touching input, keys, logging or the network. Reviewer tier: sonnet high; opus medium for WP3 and WP5 only.
3. **Design check** for UI WPs: screenshots at 360, 768, 1280; light and dark; Urdu RTL at 130% text. Look for overlap, low contrast, gradients, card-in-card, off-token values.
4. **Spec check:** the WP's acceptance line in the PRD/ADR is met. If the spec is wrong, stop and tell the user; do not silently deviate.

## 5. Brief template (copy for each subagent)
```
Goal: <one sentence>
Context: read only <PRD §x, ADR-00y, DESIGN.md §z>
Touch: <files>. Do not touch anything else.
Do: <numbered steps>
Don't: <e.g. add dependencies, change the ADR, use gradients>
Acceptance: <command to run and expected result>
Return (≤150 words): files changed, test result, anything blocked.
```

## 6. Stop and ask the user when
- Official form fields or sources cannot be verified (never fabricate field lists).
- A free model ID or quota differs from the ADR.
- Two retries at the top affordable tier have failed.
- A change would need a paid service, a new dependency, or a change to a decision recorded in the ADR.
- The Round 2 problem statement (if the user shares it) conflicts with the PRD.

## 7. Definition of done
`docker compose up` works with no `.env`; the sample session runs the full journey; unit tests and the 20-dictation eval are recorded; reviewers' findings are fixed or listed; the DESIGN.md checklist passes; the README states the free-tier privacy limits; no secrets in git history.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
