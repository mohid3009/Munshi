# Munshi: product requirements for the demo round

| | |
|---|---|
| Event | Scaler × Wispr "India Runs on Voice", Round 3 finale, on campus, 13 Dec 2026 |
| Track | 01 Civic services |
| Version | 1.0, 28 Nov 2026 |
| Status | Draft for team review |
| Audience | Our team, and any AI builder or teammate implementing it |

**Assumptions to confirm**
- The finale format ("build and demo in person") may include an on-site build window. This PRD assumes we arrive with the P0 scope working and use any on-site time for polish. Confirm the rules as soon as they are published.
- The Round 2 problem statement (live since 27 Nov) may differ from Munshi. If it does, keep the core (messy speech in, the right official form filled out) and re-point the forms catalogue.
- Form field lists in section 12 are drafts modelled on Uttar Pradesh forms. Verify every field against the official forms before the demo.
- Judging criteria for the finale are not published. Section 3 uses the likely criteria: voice flow, handling failure, technical depth, impact, demo quality.

---

## 1. Summary
Munshi is a voice-first tool for petition writers (arzi-navis) who sit outside tehsil, block and electricity offices. A villager tells their problem out loud. The writer repeats it into Munshi through **Wispr Flow**. Munshi suggests the right government form, fills in everything it heard, asks by voice only for what is missing, writes the description in formal language, and prints a replica of the form with a document checklist. The writer checks every page and stays responsible. Nobody types the story.

## 2. Problem
- A villager whose pension stopped, whose ration card is wrong, or whose electricity bill is too high must submit the right form, with the right details, to the right office.
- They can explain the problem out loud but cannot pick the form, fill it in, or write it in official language.
- Petition writers do this for a fee, but working out the form and typing it by hand is slow. A wrong form, wrong office or missing document sends the villager back, often losing a day's wages each trip.

## 3. Goals for the demo round

### Goals
| # | Goal | How judges will see it |
|---|---|---|
| G1 | A complete voice-only journey, from spoken story to printed form, in under 90 seconds | Live demo, no keyboard touched |
| G2 | Visible handling of real speech problems | Planned self-correction, misheard name, number read-back and noise moment in the script |
| G3 | Wispr Flow is clearly the voice layer | Flow hotkey on screen; Flow dictionary words configured; demo runs on Flow's app; the in-app mic is a free browser fallback so evaluators can speak with no setup |
| G4 | Trustworthy output | Every fact traceable to what was said; nothing invented; writer confirms before print |
| G5 | Credible impact story | Real petition writer feedback if we can get it; pilot plan with targets |

### Non-goals (demo round)
- Submitting to any government portal.
- User accounts, multi-device sync, payments.
- More than 3 forms plus the fallback letter.
- Any state other than Uttar Pradesh.
- Our own speech-to-text engine, or any paid service (the in-app mic uses the free browser engine; Flow's app is the primary voice experience).
- OCR of existing documents.

## 4. Users

### Primary: the petition writer
*Persona (fictional): Suresh Kumar, 46, licensed petition writer outside Mohanlalganj tehsil.*
- Writes 15 to 30 applications a day for a per-page fee.
- Speaks fast Hindi and Hinglish; reads and writes Hindi and some English and Urdu.
- Has a laptop and a printer at his stall, or an Android phone. Patchy mobile data. Noisy surroundings.
- Pain: typing formal text and checking which form and documents apply. Mistakes cost his reputation.
- Needs: speed, correct forms, a printout he can stamp and stand behind.

### Secondary: the villager
*Persona (fictional): Ram Dei, 71, widow from Sarai village.*
- Speaks Awadhi-flavoured Hindi. Cannot read.
- Her old-age pension stopped five months ago.
- Needs: one trip, the right form, and to know which papers to bring.
- Never touches the device. Hears Munshi's spoken read-back, which lets her confirm her own name and numbers.

## 5. Success metrics

### Demo-day metrics
| Metric | Target |
|---|---|
| End-to-end demo time (story spoken to printed page) | ≤ 90 s |
| Crashes or hangs in the final 3 rehearsals | 0 |
| Time from Flow finishing typing to Munshi's spoken reply | ≤ 5 s at p95 |
| Correct form suggested on the eval set (section 15) | ≥ 18 of 20 |
| Fields filled correctly on the eval set | ≥ 90% |
| Invented facts on the eval set | 0 (hard requirement) |
| Unsure or missing fields asked about rather than guessed | 100% |

### Pilot metrics (for the impact slide)
| Metric | Target |
|---|---|
| Time per form, before vs after | ≥ 50% less |
| Forms returned for wrong form, office or documents | One third fewer than each writer's baseline |
| Names and IDs correct on printed forms | ≥ 95% |
| Writers still using Munshi in week 4 | ≥ 7 of 10 |

## 6. User journey (the voice flow)
Every Munshi reply appears in the "Munshi" line at the top of the screen and is spoken with browser speech synthesis in the chosen UI language. Examples below are in Hindi.

| Step | Writer says (through Flow) | Munshi says and shows |
|---|---|---|
| 0. First launch | Taps a language | Full-screen picker: हिन्दी, English, اردو. Then a one-time setup card: name, licence number, district, Flow check |
| 1. Start | – | "ग्रामीण की बात बोलिए।" Story box focused |
| 2. Story | "Pension chaar mahine se band hai, nahi nahi, paanch mahine, naam Ram Dei, pati Shyam Lal, gaon Sarai." | Text appears as Flow types. 1.5 s after typing stops: skeleton loader |
| 3. Form suggestion | – | "यह पेंशन रुकने की शिकायत है। जनसुनवाई शिकायत फ़ॉर्म भरें?" Best match with a reason, two alternatives below |
| 3a. Accept | "Haan" | Form opens |
| 3b. Reject | "Nahi, bijli wala form" | Switches form; matching values carry over |
| 4. Fill and read back | – | "राम देई, पति श्याम लाल, गाँव सराय भर दिए। मोबाइल नंबर बताइए।" Filled fields marked ✓, missing ✗, unsure ? (icon plus text) |
| 5. Answer | "Mobile nau aath saat chhe paanch chaar teen do ek shunya" | "मोबाइल 9 8 7 6 5 4 3 2 1 0 लिखा। सही है?" (spoken digit by digit) |
| 5a. Confirm | "Haan" | Field ✓; asks for the next missing field |
| 5b. Correct | "Nahi, aakhri do ek nau" | Replaces value, reads back again |
| 5c. Fix a name | "Naam Ram Dei hai, Devi nahi" | "नाम राम देई किया। सही है?" |
| 6. Description | – | Formal description fills the विवरण box: "आवेदिका राम देई की वृद्धावस्था पेंशन पाँच माह से बंद है…" |
| 7. Print | "Print karo" | If a required field is empty: "एक चीज़ बाकी: ज़िला। फिर भी प्रिंट करें?" Otherwise: "फ़ॉर्म तैयार है।" Print dialog opens |
| 8. Next villager | "Naya" | "पिछला फ़ॉर्म सहेज लिया। अगले ग्रामीण की बात बोलिए।" |

**If no form fits:** "इसके लिए कोई फ़ॉर्म नहीं मिला। सादा प्रार्थना-पत्र बनाऊँ?" Then the plain application letter template (section 12.4).

## 7. Functional requirements
Priority: **P0** must work in the demo, **P1** should work, **P2** only if time remains.

### 7.1 Language and setup
| ID | Requirement | Pri |
|---|---|---|
| FR-1 | First-launch language picker (हिन्दी, English, اردو); choice saved; switchable from the header at any time | P0 |
| FR-2 | `<html lang>` and `dir` follow the UI language; Urdu renders right to left using logical CSS properties only | P0 |
| FR-3 | All UI strings come from `locales/hi.json`, `en.json`, `ur.json`; no hard-coded strings in components | P0 |
| FR-4 | One-time writer profile: name, licence number, district (used on page two of every printout) | P0 |
| FR-5 | Flow setup card: link to wisprflow.ai, and a copyable list of words to add to Flow's dictionary (scheme names, officer titles, demo villages) | P1 |
| FR-6 | Letter and form language toggle (Hindi or English), separate from UI language | P1 |

### 7.2 Voice input through Wispr Flow
| ID | Requirement | Pri |
|---|---|---|
| FR-7 | The active text box is always focused so Flow types into it; focus returns there after every Munshi reply | P0 |
| FR-8 | Debounce `input` events: process 1500 ms after the last change (Flow inserts text in bursts) | P0 |
| FR-9 | Each request carries a request id; an AbortController cancels the previous one; late responses are ignored | P0 |
| FR-10 | Short replies are checked against a command list **before** any AI call (section 9.4): yes, no, print, new, change form, undo, stop speaking | P0 |
| FR-11 | Ctrl+Enter processes immediately; Esc stops speech playback | P1 |

### 7.3 Form suggestion
| ID | Requirement | Pri |
|---|---|---|
| FR-12 | `/api/suggest` returns the top 3 forms with a reason and confidence from 0 to 1 | P0 |
| FR-13 | If top confidence < 0.6, or fewer than 2 facts are recognisable, Munshi says what it heard and asks the writer to repeat instead of guessing | P0 |
| FR-14 | The writer can accept by voice, pick an alternative by voice or tap, or name any form | P0 |
| FR-15 | Switching forms carries over values whose field keys match | P1 |

### 7.4 Filling and confirming
| ID | Requirement | Pri |
|---|---|---|
| FR-16 | `/api/fill` returns, for the chosen form's fields only, `{value, status, heard}` | P0 |
| FR-17 | Server marks a value unsure if `heard` is not found in the input text (blocks invented facts) | P0 |
| FR-18 | Server converts Hindi, Urdu and English number words and Devanagari digits to ASCII digits; checks length (mobile 10, Aadhaar 12, others per form) | P0 |
| FR-19 | Merge rule: newest value wins; replacing an ok value marks it unsure and keeps `previous` | P0 |
| FR-20 | Munshi reads back names and every newly filled field, then asks for the next missing required field in form order | P0 |
| FR-21 | Numbers are spoken digit by digit in read-back | P0 |
| FR-22 | Yes confirms the current field; no plus a value replaces it; no alone asks again | P0 |
| FR-23 | Every field is also editable by tap and keyboard (accessibility and fallback) | P0 |
| FR-24 | "Undo" restores the previous value of the last changed field | P1 |

### 7.5 Description and formal text
| ID | Requirement | Pri |
|---|---|---|
| FR-25 | The `longtext` field is generated from filled facts only: no repetition, side remarks or emotion; formal register; within the field's length | P0 |
| FR-26 | Any number or proper noun in the description that is not in filled facts triggers one regeneration, then a visible warning | P0 |
| FR-27 | A "show original" toggle shows the writer's dictated text beside the description | P1 |

### 7.6 Preview and print
| ID | Requirement | Pri |
|---|---|---|
| FR-28 | Preview renders a replica of the form: same sections, labels and order; character boxes for IDs; ticked choice boxes | P0 |
| FR-29 | A4 print stylesheet; page one is the form, page two is the document checklist, where to submit, and the writer's name, licence number and seal box | P0 |
| FR-30 | Printing with empty required fields asks for confirmation by voice | P0 |
| FR-31 | Fallback plain application letter when no form fits | P1 |
| FR-32 | Save as PDF through the browser print dialog | P1 |

### 7.7 Sessions
| ID | Requirement | Pri |
|---|---|---|
| FR-33 | Each villager is a session saved to IndexedDB; "new" starts the next one | P0 |
| FR-34 | Today's sessions list with name, form and status; reopen to reprint | P1 |
| FR-35 | Sessions auto-delete after 24 hours; manual delete per session | P1 |

## 8. Failure handling requirements
| ID | Situation | Behaviour | Munshi says | Pri |
|---|---|---|---|---|
| ER-1 | Mixed languages and scripts in one sentence | Accepted; values written in form language; source words kept in `heard` | – | P0 |
| ER-2 | Dialect word (Awadhi, Bhojpuri) | Mapped to standard Hindi; if unsure, field marked ? | "गाँव का नाम 'सराय' सुना। सही है?" | P0 |
| ER-3 | Self-correction Flow did not remove | Last stated value wins, marked unsure | "पाँच महीने लिखा, चार नहीं। सही है?" | P0 |
| ER-4 | Contradiction across turns | Newest wins, previous kept | "पहले 'सराय' कहा था, अब 'सरैया'। कौन सा सही है?" | P0 |
| ER-5 | Wrong number length | Field unsure | "मोबाइल में 9 अंक आए, 10 चाहिए। दोबारा बताइए।" | P0 |
| ER-6 | Garbled text from crowd noise | No guess; show and say what was understood | "मैंने इतना सुना: … कृपया दोबारा बोलिए।" | P0 |
| ER-7 | Two problems in one story | Fill the first; offer a second session | "एक और समस्या मिली: बिजली बिल। उसका फ़ॉर्म अलग से भरें?" | P1 |
| ER-8 | No Hindi or Urdu voice in the browser | Replies shown as text only; one notice | "इस ब्राउज़र में आवाज़ उपलब्ध नहीं, जवाब लिखकर दिखेंगे।" | P0 |
| ER-9 | Flow not installed or not typing | Setup card; typing still works | – | P1 |
| ER-10 | Offline | Banner; text and session saved; requests queued and sent on reconnect | "इंटरनेट नहीं है। बात सहेज ली, जुड़ते ही आगे बढ़ूँगा।" | P0 |
| ER-11 | API error or timeout (8 s) | Inline error, retry button; never clear any text | "जवाब नहीं आया। फिर से कोशिश करें?" | P0 |
| ER-12 | Invalid AI output (fails schema) | One automatic retry, then ER-11 | – | P0 |

## 9. System design

### 9.1 Architecture
```
Writer's voice
   │
Wispr Flow (on device) ── types cleaned text ──►  Munshi PWA (browser)
                                                   ├─ Command parser (local, no AI)
                                                   ├─ State machine + session (IndexedDB)
                                                   ├─ Read-back (speechSynthesis)
                                                   └─ Form renderer + print view
                                                          │  HTTPS
                                                          ▼
                                                  Next.js route handlers
                                                   ├─ /api/suggest ─┐
                                                   ├─ /api/fill ────┼─► LLM (structured JSON output)
                                                   └─ server checks ┘   (heard check, numbers, lengths, merge, Zod)
```
- The server is stateless and does not log request bodies (villager data stays on the device).
- The LLM API key lives only on the server.

### 9.2 Stack
Next.js (App Router) and TypeScript, Tailwind, Zod, idb-keyval for IndexedDB, a service worker for the PWA, Phosphor icons. LLM: free tier first (Gemini Flash by default, Groq as backup, optional local Ollama; no paid services), switchable with `LLM_PROVIDER`; see MUNSHI-ADR.md ADR-002. Runs in Docker Compose (ADR-007).

### 9.3 State machine
```
language → setup → listening → suggesting → choosing_form → filling ⇄ confirming → describing → preview → printed → listening
                         ↘ error (retry returns to the previous state)
```

### 9.4 Command parser (local, runs before any AI call)
Input is normalised (lowercase, trimmed, Devanagari and Roman both checked). If the whole input matches one of these, act without an AI call:

| Intent | Examples |
|---|---|
| yes | haan, ha, ji, sahi hai, theek hai, yes, हाँ, सही है, جی |
| no | nahi, galat, no, नहीं, غلط |
| print | print karo, chhaap do, प्रिंट करो |
| new | naya, agla, अगला, नया |
| change form | form badlo, doosra form |
| undo | wapas karo, pichla hatao, undo |
| stop speaking | ruko, chup, बस |

"no" followed by more words is treated as a correction and sent to `/api/fill`.

### 9.5 API contracts
**POST /api/suggest**
```json
// request
{ "text": "Pension chaar mahine se band hai...", "uiLang": "hi" }
// response
{ "requestId": "r_1042", "suggestions": [
  { "formId": "jansunwai_complaint", "reason": "पेंशन रुकने की शिकायत", "confidence": 0.86 },
  { "formId": "ration_card_correction", "reason": "...", "confidence": 0.07 },
  { "formId": "electricity_bill_revision", "reason": "...", "confidence": 0.03 } ],
  "understood": "राम देई की पेंशन पाँच महीने से बंद" }
```

**POST /api/fill**
```json
// request
{ "text": "naam Ram Dei hai, Devi nahi", "formId": "jansunwai_complaint",
  "values": { "applicant_name": { "value": "राम देवी", "status": "ok", "heard": "Ram Devi" } } }
// response
{ "requestId": "r_1043", "values": {
  "applicant_name": { "value": "राम देई", "status": "unsure", "heard": "Ram Dei", "previous": "राम देवी" } },
  "nextAsk": "applicant_name", "say": "नाम राम देई किया। सही है?" }
```
`say` is built in code from templates, not written freely by the AI.

### 9.6 Server checks (in order)
1. Zod-validate the AI output; on failure retry once.
2. For each field: if `heard` is not a substring of the normalised input, set status unsure.
3. Normalise numbers (number words and Devanagari digits to ASCII; strip spaces); check type and length.
4. Merge with current values (newest wins; replacing ok sets unsure and stores `previous`).
5. Choose `nextAsk`: first required field in form order that is missing or unsure.
6. Build `say` from the read-back template.

### 9.7 Prompts (outline; tune during the build)
- **Suggest:** system lists each form's id and "when to use" text; asks for the top 3 with reason and confidence; must answer "unknown" when unsure.
- **Fill:** system gives the form's field keys, types and labels; rules: only facts stated in this text, exact source words in `heard`, never infer IDs or numbers, names in Devanagari, return only listed keys.
- **Describe:** input is the filled facts only; output is a formal description in the form language, within the field length, no new facts.

## 10. Data model

### 10.1 Form definition (one JSON file per form in `/forms`)
```json
{
  "id": "jansunwai_complaint",
  "name": { "hi": "जनसुनवाई शिकायत", "en": "Jansunwai complaint" },
  "useWhen": "Pension, scheme payment or service stopped or delayed",
  "submitTo": { "hi": "जनसुनवाई पोर्टल / तहसील", "en": "Jansunwai portal or tehsil" },
  "sections": [
    { "title": { "hi": "आवेदक का विवरण", "en": "Applicant" },
      "fields": [
        { "key": "applicant_name", "label": { "hi": "नाम", "en": "Name" }, "type": "text", "required": true },
        { "key": "mobile", "label": { "hi": "मोबाइल", "en": "Mobile" }, "type": "digits", "length": 10, "required": true }
      ] }
  ],
  "documents": [ { "hi": "आधार कार्ड", "en": "Aadhaar card" } ]
}
```

### 10.2 IndexedDB stores
- `settings`: uiLang, formLang, writer `{ name, licenceNo, district }`, voiceOn.
- `sessions`: `{ id, createdAt (ISO 8601), formId, values, story, status: "filling" | "printed" }`.
- `queue`: pending requests while offline.

## 11. UX and visual design

> **[DESIGN.md](DESIGN.md) is the source of truth for visual design** (logo, colour tokens with accent `#5D917D`, typography, icons, layout, components, motion, accessibility). Where the palette table or type notes below differ from it, DESIGN.md wins. Logo files: `brand/munshi-mark.svg`, `brand/munshi-logo.svg`.

### 11.1 Screens
1. **Language picker:** three large cards with the language name in its own script.
2. **Setup:** writer profile and Flow check.
3. **Workspace** (desktop: two columns; phone: stacked):
   - Top: the "Munshi" reply line with speaker and mute icons.
   - Left: the conversation (story box, reply history, correction box).
   - Right: the form, with sections, field rows and status badges.
   - Bottom bar: one primary action that changes with state (समझो, फ़ॉर्म चुनें, प्रिंट करें).
4. **Preview:** the replica form and page two, with a print button.
5. **Today:** list of today's sessions.

### 11.2 Visual system (from our design skill)
- **Colours (flat, no gradients):**

| Token | Value | Use |
|---|---|---|
| sand-50 | `#F7F3EC` | Page background |
| sand-100 | `#EFE7DA` | Cards |
| sand-300 | `#D9CBB4` | Card borders |
| stone-500 | `#7A7268` | Input borders (3:1 against sand) |
| charcoal-900 | `#1F1F1F` | Text, primary buttons |
| charcoal-600 | `#4A4640` | Secondary text |
| ok | `#2E6B3F` | ✓ status |
| unsure | `#8A5A00` | ? status |
| missing | `#A3362B` | ✗ status |

- **Type:** Manrope for Latin; Noto Sans Devanagari and Noto Nastaliq Urdu for those scripts. Tailwind type scale only; body at least 16 px; no italics; nothing heavier than semibold.
- **Spacing:** only 4, 8, 12, 16, 24, 32, 48, 64 px. Cards padded 24 px; 32 px between columns; generous margins.
- **Shape:** cards `rounded-2xl`; inner elements `rounded-lg`; borders on all sides only.
- **Motion:** `cubic-bezier(0.22, 1, 0.36, 1)`, 300 to 500 ms, transform and opacity only; reduced motion replaces movement with fades.
- **States:** hover, active scale 0.98, visible 2 px focus ring, skeleton loaders shaped like the form, composed empty state, inline errors. No exclamation marks in messages.

### 11.3 Accessibility
- WCAG 2.2 AA contrast for all text and controls.
- Touch targets at least 48 px.
- Status shown with icon and text, never colour alone.
- Munshi's replies in an `aria-live="polite"` region.
- Full keyboard use; skip link; every field labelled.
- Text size toggle (100%, 125%, 150%).
- Everything reachable by voice is also reachable by tap and keyboard.

## 12. Demo forms catalogue (drafts; verify against official forms)

### 12.1 `jansunwai_complaint` (stopped pension)
| Field | Type | Required |
|---|---|---|
| applicant_name | text | yes |
| relation_name (father or husband) | text | yes |
| mobile | digits, 10 | yes |
| district | choice (UP districts) | yes |
| tehsil | text | no |
| village | text | yes |
| pension_id | text | yes |
| subject | text | yes |
| description | longtext, 1000 chars | yes |

Documents: Aadhaar, bank passbook copy, pension ID or last payment proof, age proof.

### 12.2 `ration_card_correction`
| Field | Type | Required |
|---|---|---|
| ration_card_no | text | yes |
| head_of_family | text | yes |
| member_name | text | yes |
| field_to_correct | choice (name, age, relation, address) | yes |
| wrong_value | text | yes |
| correct_value | text | yes |
| aadhaar | digits, 12 | yes |
| reason | longtext, 500 chars | no |

Documents: ration card copy, Aadhaar of all members, proof of the correct detail.

### 12.3 `electricity_bill_revision`
| Field | Type | Required |
|---|---|---|
| account_no | digits | yes |
| consumer_name | text | yes |
| address | text | yes |
| bill_month | date (month) | yes |
| billed_amount | digits | yes |
| meter_reading | digits | no |
| reason | longtext, 500 chars | yes |

Documents: disputed bill, last paid receipts, meter photo, Aadhaar.

### 12.4 Fallback: plain application letter
सेवा में, officer and office; विषय; महोदय; three short paragraphs (who, what went wrong and since when, exact request); प्रार्थी with name, relation, village, date.

## 13. Non-functional requirements
| Area | Requirement |
|---|---|
| Latency | Flow stops typing to spoken reply ≤ 5 s at p95 (1.5 s debounce + ≤ 3 s AI + checks) |
| Reliability | Demo mode `?demo=1` serves recorded AI responses for the scripted inputs, so the demo survives bad Wi-Fi |
| Offline | App shell and fonts cached; sessions persist; requests queue |
| Privacy | No villager data stored on the server or in logs; sessions auto-delete after 24 h |
| Security | API key server-side only; input length capped at 4,000 characters; rate limit per IP |
| Browsers | Chrome desktop (Windows) and Chrome Android, latest versions |
| Print | Correct on A4 from Chrome; Devanagari renders without broken conjuncts |

## 14. Demo plan

### 14.1 Setup
- Laptop with Wispr Flow installed and signed in; dictionary words added; hotkey tested.
- External USB microphone (the hall will be noisy).
- Printer connected and tested with a Devanagari page.
- Phone hotspot as a backup connection.
- Browser: one tab, notifications off, zoom set so the form is readable from the back.
- Backup: screen recording of the full run, on the laptop and a USB drive.

### 14.2 Cast
- **Villager:** a teammate playing Ram Dei, speaking slowly in Awadhi-flavoured Hindi.
- **Petition writer:** a teammate at the laptop, using only Flow.
- **Narrator:** the third teammate, speaking to judges.

### 14.3 Script (3 minutes)
| Time | Moment | What judges see |
|---|---|---|
| 0:00–0:25 | Hook | Narrator: the petition writer outside the tehsil; one wrong form means another lost day |
| 0:25–0:45 | Story | Villager tells her problem; writer repeats it through Flow, including "chaar, nahi nahi, paanch mahine" |
| 0:45–1:00 | Form suggestion | Munshi speaks the form suggestion; writer says "haan" |
| 1:00–1:30 | Fill and confirm | Munshi reads back names, asks for the mobile; writer says it; Munshi reads it digit by digit; writer corrects one digit |
| 1:30–1:45 | Failure moment | Writer fixes a misheard name ("Ram Dei hai, Devi nahi") |
| 1:45–2:05 | Print | "Print karo"; Munshi flags the missing district; writer gives it; page comes out of the printer |
| 2:05–2:25 | How it works | One diagram: Flow → Munshi → checks → form. Point out the invented-facts check |
| 2:25–2:45 | Impact | Pilot targets; real writer quote if we have one |
| 2:45–3:00 | Ask | Pilot with 10 writers in one district |

### 14.4 Likely judge questions
| Question | Answer |
|---|---|
| Why doesn't the villager talk to the app directly? | The writer is accountable and already trusted; villagers rarely own suitable devices. Direct mode is the roadmap. |
| What if it fills something wrong? | Every value must trace to words actually said; names and numbers are read back; the writer confirms before print. |
| Why Wispr Flow and not your own speech-to-text? | We built no speech engine. Flow already removes fillers and self-corrections and handles code-switching; we spent our time on forms and checks. |
| Are these the real forms? | Modelled on official UP forms, verified field by field (do this before the demo). |
| How does it scale? | Forms are data; a new form or state is a JSON file. |
| Who pays? | Writers, from fees they already charge, if the pilot shows time saved. Validate before claiming. |

## 15. Evaluation plan
- 20 dictations: 8 clean, 8 with self-corrections and mixed scripts, 4 incomplete or noisy. At least 6 recorded through Flow by a speaker with a regional accent.
- For each: expected form, expected field values, expected missing fields.
- Run after every prompt change; record form accuracy, field accuracy, invented facts, and unsure handling.
- Ship gate for demo: meets the section 5 demo targets.

## 16. Timeline (today is 28 Nov)
| Date | Milestone |
|---|---|
| 29 Nov | Round 2 submission |
| 30 Nov – 1 Dec | Verify forms against official sources; write eval set; set up repo, design tokens, locales |
| 2 Dec | Shortlist announced. Go or no-go for the finale build |
| 3–4 Dec | P0: language picker, setup, story box with debounce, `/api/suggest`, command parser |
| 5–6 Dec | P0: `/api/fill`, server checks, read-back, confirm loop |
| 7 Dec | P0: description, preview replica, print stylesheet. **Full happy path working** |
| 8 Dec | Failure handling (section 8); demo mode fixtures; run eval |
| 9 Dec | P1 items; accessibility pass; Urdu RTL check; phone layout check |
| 10 Dec | Freeze features. Rehearsal 1 on the demo laptop and printer; record backup video |
| 11 Dec | Fix rehearsal issues. Rehearsal 2 with a timer and a noisy background |
| 12 Dec | Rehearsal 3; pack hardware; final backup recording |
| 13 Dec | Finale |

## 17. Team roles (up to 3)
| Role | Owns |
|---|---|
| Builder 1 | API routes, prompts, server checks, eval set |
| Builder 2 | UI, design system, form renderer, print view, PWA |
| Builder 3 | Forms research and verification, locales, demo script, pitch, judge questions; plays the villager |

All three build by voice through Flow and keep a short screen recording of it for the pitch.

## 18. Risks
| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Flow mishears rural speech or dialect | Medium | High | Writer re-speaks in clearer Hindi; read-back; dictionary words; eval on accented speech |
| Venue Wi-Fi fails | Medium | High | Hotspot; demo mode fixtures; backup video |
| Browser lacks a Hindi voice on the demo laptop | Low | Medium | Test the exact laptop early; text-only fallback |
| Form fields differ from official forms | Medium | Medium | Verify by 1 Dec; say "modelled on" if not exact |
| AI suggests the wrong form | Low | Medium | Confidence threshold; two alternatives; voice switch |
| Printer fails | Low | Medium | Show the preview and save as PDF |
| Round 2 problem statement differs from Munshi | Unknown | High | Keep the core; re-point the forms catalogue |
| Scope creep | High | Medium | P0 only until the 7 Dec happy path works |

## 19. Open questions
1. What are the finale rules: is an on-site build window required, and how long is the demo slot?
2. Does the Round 2 problem statement fit Munshi?
3. Which exact official forms and versions do we model, and where do we cite them?
4. Can we get one real petition writer to try it before 13 Dec?
5. Does the demo laptop's Chrome have Hindi and Urdu speech voices?
6. Which LLM do we use, and does our free or credit tier cover rehearsals plus the demo?

## 20. Out of scope (later)
- Direct villager mode on a shared kiosk.
- More states and languages (Bhojpuri UI, Tamil, Bengali).
- Portal submission and status tracking.
- OCR of existing documents to pre-fill IDs.
- Writer billing and receipts.
