# DESIGN.md: Munshi visual system

Source of truth for visuals. Derived from PRD §11.2 and expanded, never contradicted.
If this file and another doc disagree, this file wins on visuals. Implementation lives in
`app/globals.css` (tokens), `app/layout.tsx` (fonts), `app/components/ui/` (components),
`brand/` (marks), `app/dev/gallery` (review surface).

## 1. Principles

0. Theme: **paper and ink**. Warm paper, green-black ink, one deep teal for the action, saffron kept for the mark and small accents. Civic and warm, never a SaaS dashboard.
1. Calm, paper-like, legible at arm's length in a crowded office.
2. One primary action per screen; everything else recedes.
3. Status is always icon **and** word; colour is a reinforcement, never the message.
4. Flat surfaces, real borders, generous space. The interface is a form, not a dashboard.
5. Nothing decorative that a low-vision or first-time smartphone user must decode.

## 2. Brand marks

| File | Use | Minimum |
|---|---|---|
| `brand/munshi-mark.svg` | App icon, favicon, avatar, print header mark | 24 px |
| `brand/munshi-logo.svg` | Landing header, README, print footer | 120 px wide |

- Motif: a flat quill nib (brand teal `#1D5B55`) with a saffron vent, slit and writing
  stroke (`#E59A2B`). Two colours only. In the app (`Logo.tsx`) both follow the theme tokens. No gradients, no outlines, no shadows.
- Geometry is built from straight edges and circles so it survives at 16 px.
- Clear space on all sides: half the mark's width. Never place the mark on a photo.
- The wordmark is Manrope semibold, tracked -0.2. Do not re-typeset it in another face.
- Marks are SVG only; no raster exports in the repo.

## 3. Colour tokens

Flat fills only. Tokens are the API: components use `bg-sand-100`, never `#EFE7DA`.

### Light (default)

| Token | Value | Role |
|---|---|---|
| `sand-50` | `#F4EDE0` | Page (paper on the desk) |
| `sand-100` | `#FBF7EC` | Raised surface: cards, bubbles, sheets |
| `sand-200` | `#EAE1CF` | Hover surface, neutral chip fill, skeleton |
| `sand-300` | `#D3C5A8` | Card borders, dividers (decorative) |
| `stone-500` | `#797C70` | Input and control borders |
| `charcoal-900` | `#1B2420` | Ink: body text |
| `charcoal-800` | `#2A3732` | Ink, one step softer |
| `charcoal-600` | `#46524B` | Secondary text, hints, placeholders |
| `paper` | `#FFFDF8` | Input and print surface |
| `brand` / `brand-hover` | `#1D5B55` / `#154641` | Primary button, links, selected state |
| `on-brand` | `#FAF5E9` | Label on `brand` |
| `saffron` | `#E59A2B` | Decorative only: mark, page rule, highlight bars |
| `ok` / `ok-soft` | `#23653A` / `#E0EDDC` | Confirmed |
| `unsure` / `unsure-soft` | `#855000` / `#FBEAC4` | Please check |
| `missing` / `missing-soft` | `#A22F27` / `#F8DFD8` | Missing or invalid |
| `accent` | `#2F7A70` | Decorative fills, large graphics |
| `accent-strong` / `focus` | `#1D5B55` | Accent text and links, 2 px focus ring |
| `scrim` | `rgb(27 36 32 / 0.55)` | Sheet backdrop |

Measured (WCAG ratios): ink on page 13.7, on card 14.9; `charcoal-600` on page 7.0, on card 7.6,
on sand-200 6.3; `on-brand` on `brand` 7.2 (hover 9.7); `brand` text on page 6.7, on card 7.3;
`ok` on `ok-soft` 5.8; `unsure` on `unsure-soft` 5.6; `missing` on `missing-soft` 5.6;
`stone-500` against page 3.7, card 4.0, paper 4.2, sand-200 3.3 (UI, needs 3:1).
`saffron` is 2.0:1 on paper and `accent` 4.4:1, so neither carries text or a lone signal.

### Dark (its own palette: green-black paper, cream ink, lifted teal)

Applied by `prefers-color-scheme: dark`, or `.dark` / `[data-theme='dark']` on `<html>`.
The same token names are redefined, so components need no `dark:` variants.

| Token | Dark value | Role |
|---|---|---|
| `sand-50` / `100` / `200` / `300` | `#111917` / `#18211E` / `#212D29` / `#33433D` | Page, card, hover, border |
| `stone-500` | `#7E8F86` | Control borders (5.2 on page, 4.8 on card) |
| `charcoal-900` / `800` / `600` | `#F0EADB` / `#DAD6C6` / `#B8C2B8` | Ink (14.9), softer, secondary (9.7) |
| `paper` | `#141C19` | Input surface |
| `brand` / `brand-hover` / `on-brand` | `#7CC6B8` / `#9AD6CA` / `#0E1816` | Action fill, hover, label (9.2) |
| `saffron` | `#F0B450` | Decorative |
| `ok` / `ok-soft` | `#78C595` / `#1B3326` | 6.6 |
| `unsure` / `unsure-soft` | `#EDB04A` / `#392C14` | 7.1 |
| `missing` / `missing-soft` | `#EE9188` / `#3E2220` | 6.2 |
| `accent` / `accent-strong` / `focus` | `#5FA89B` / `#7CC6B8` / `#7CC6B8` | Brand text 9.0 on page |
| `scrim` | `rgb(5 9 8 / 0.72)` | Sheet backdrop |

The primary button is `brand` fill with an `on-brand` label in both themes.
Print always uses the light palette on white, whatever the screen theme.

## 4. Typography

| Script | Family (self-hosted variable woff2) | CSS var |
|---|---|---|
| Latin, digits | Manrope 200-800 | `--font-latin` |
| Devanagari | Noto Sans Devanagari 100-900 | `--font-devanagari` |
| Urdu | Noto Nastaliq Urdu 400-700 | `--font-urdu` |
| Tamil | Noto Sans Tamil 100-900 | `--font-tamil` |

Files live in `app/fonts/` and are committed; the Docker build never reaches the network.
Stack order is Latin first, then the script face, so mixed strings keep Latin digits.
Body copy is never below 16 px. Nothing heavier than semibold (600). No italics anywhere;
`em`/`i` are normalised to upright.

| Token | Size / line | Use |
|---|---|---|
| `text-display` | 40 / 46 | Welcome greeting (md and up), print title |
| `text-h1` | 30 / 38 | Screen title |
| `text-h2` | 24 / 32 | Section title |
| `text-h3` | 20 / 28 | Card title, sheet title |
| `text-body-lg` | 18 / 28 | Story box, Munshi reply |
| `text-body` | 16 / 26 | Field values, banners, body |
| `text-label` | 14 / 20 | Field labels, hints, chips |
| `text-meta` | 12 / 18 | Timestamps only, never field content |

Urdu is no longer a UI language; its font file and locale were removed.
Devanagari and Tamil get more leading: `:root:lang(hi)` and `:root:lang(ta)` in `globals.css`
redefine every `--text-*--line-height` (body 1.8 and 1.85, h1 1.45 and 1.5). Do not tighten.
Latin tracking is -0.02em display, -0.015em h1, -0.01em h2; it is reset to 0 for hi and ta
(negative tracking breaks conjuncts). Headings and labels are semibold, body regular.

## 5. Spacing, shape and layout

- Spacing steps only: **4, 8, 12, 16, 24, 32, 48, 64 px** (`1,2,3,4,6,8,12,16` in Tailwind).
- Cards: `rounded-2xl` (16 px), `p-6` (24 px), `border border-sand-300`.
- Inner elements: `rounded-lg` (8 px). Sheets: `rounded-2xl` on desktop.
- Borders on all four sides. No single-side decorative borders, no shadows except the
  sheet scrim (`bg-scrim`).
- Workspace: one column below 768 px; two columns (`md:grid-cols-2`) at 768 px and above,
  with a **32 px** column gap (`gap-8`). Conversation first, form second in DOM order.
- Page gutters: 16 px below 640 px, 24 px at 768 px, 32 px at 1280 px. Content max 72 rem.
- Bottom action bar on phones: one primary button, full width, 16 px inset, 48 px tall.
- Print: A4 portrait, form replica at true scale, 12 mm margins, no card borders, black on
  white, Devanagari conjuncts intact.

## 6. Motion

- Easing: `cubic-bezier(0.22, 1, 0.36, 1)` (`ease-munshi`), 300-500 ms; micro-interactions
  (hover, press, control colour) 150-200 ms.
- Animate **transform and opacity only** (colour transitions on hover are the single exception).
  Never height, width, top, left.
- Active press: `scale(0.98)`.

| Name (`animate-*`) | Effect | Time | Used for |
|---|---|---|---|
| `screen-in` | fade + 8 px rise | 400 ms | Each screen family (wrapper in `page.tsx`), welcome sketch |
| `msg-in` | fade + 8 px rise + scale .98 | 400 ms | Chat bubbles, banners, language rows, Today rows |
| `tick` | scale .6 to 1 + fade | 300 ms | Step-trail "done" icon |
| `settle` | scale 1.25 to 1 + fade | 500 ms | The "New" marker on a field |
| `rule-in` | scaleX 0 to 1 + fade | 500 ms | Saffron page rule, welcome sketch bars |
| `sheet-in` / `sheet-out` | 16 px rise or drop + fade | 360 / 300 ms | Sheet; it stays mounted (inert) until the exit ends |
| `fade-in` / `fade-out` | opacity | 300 ms | Scrim |
| `ws-reveal` | fade + 8 px rise, staggered 120 ms | 400 ms | New field values |

- Nothing delays interaction or status: animations are entrances only, `aria-live` regions are
  untouched, and exits never block focus (the exiting sheet is `inert`).
- Reduced motion: every entrance becomes a 200 ms fade; `tick`, press scale, hover underline and
  loops stop. No travel, no bounce.
- Loops: the loading spinner, and the **skeleton opacity pulse** (1600 ms, 1 to .5), only while work
  is running (`data-busy="true"`). No other looping animation.

## 7. States

| State | Treatment |
|---|---|
| Hover | Surface moves one step: `sand-100` → `sand-200`; primary → `brand-hover`; borders darken to `charcoal-600` |
| Active | `scale(0.98)`, 300 ms |
| Focus | 2 px `focus` ring, 2 px offset, on every interactive element |
| Disabled | 60% opacity, no pointer events, still labelled |
| Loading | Label kept, spinner replaces the leading icon, `aria-busy="true"` |
| Error | `missing` border plus inline text under the field, `role="alert"` |
| Empty | Composed sentence plus the next action, never a bare icon |
| Skeleton | `.skeleton` blocks shaped like the form rows; opacity pulse only while `data-busy="true"` |

## 8. Components (`app/components/ui/`)

All are client components, typed, tokenised, and take their copy from props.

- **Button**: `primary` (`brand` fill, one per screen), `secondary`, `ghost`. `min-h-12`, `rounded-lg`,
  `px-6`, semibold 16, active scale .98, `loading` and `block` flags.
- **Input**: `label` is required; optional `hint`, `error`, `id`. 48 px tall, `paper` fill,
  `stone-500` border, 3:1 minimum, error sets `aria-invalid` and `aria-describedby`.
- **Chip**: `ok | unsure | missing | neutral`. Phosphor icon at 16 px plus a word. No
  icon-only status.
- **Banner**: `info | success | error | offline`. `error` is `role="alert"`; the rest are
  `role="status"` with `aria-live="polite"`. Optional title and trailing action.
- **Sheet**: bottom sheet below 768 px, floating side panel above; `role="dialog"`,
  `aria-modal`, focus trap, Escape and backdrop close, focus restored on exit.

App shell and screen components (`app/components/shell`, `screens`, `workspace`):

- **Header**: logo, wordmark, `nav` with Today and Settings (underline grows from the centre on
  hover), language select. 72 px tall, bottom border, not sticky. Wordmark hides under 25 rem when nav shows.
- **PageTitle**: saffron rule (48 x 4 px), h1, one intro line. Used on Setup; the form panel repeats the rule.
- **Welcome** (`LanguagePicker`): two columns from 768 px. Start: mark, greeting in Devanagari, Latin
  and Tamil (art, `aria-hidden`), a form sketch built from bars. End: h1 and three 80 px language rows.
  Stacked on phones with the sketch hidden.
- **Chat**: Munshi bubbles on `sand-100` with a mark avatar; writer bubbles in `brand` with `on-brand`
  text; the corner nearest the speaker is squared (`rounded-ss-sm` / `rounded-se-sm`).
- **Segmented** (Settings): selected = `brand` fill plus a check icon, so it is not colour alone.
- **Empty and loading**: icon tile, sentence, hint; skeleton rows in the form panel while busy.

Munshi's reply line is an `aria-live="polite"` region and is never interrupted by banners.

## 9. Icons

- One set only: **Phosphor Regular**, imported from `@phosphor-icons/react`, weight
  `regular`. 16 px inline with labels, 20 px in buttons and banners, 24 px standalone.
- Icons are `aria-hidden` when a visible label exists; otherwise the control carries an
  `aria-label`.
- No emoji, no mixed icon families, no filled/duotone variants.

## 10. Accessibility (WCAG 2.2 AA)

- 4.5:1 body text, 3:1 large text, borders and focus indicators.
- Touch targets at least 48 x 48 px, including icon buttons and chip rows.
- Status: icon + text. Never colour alone.
- Full keyboard use, logical focus order, visible focus, skip link to `#main-content`.
- Every field has a persistent visible label; placeholders are examples, not labels.
- Text size toggle 100 / 125 / 150% via `html[data-text]`; layout must not clip at 150%
  and Urdu RTL at 130%.
- `prefers-reduced-motion` respected; `prefers-contrast` keeps borders at full strength.
- Language and direction are declared per block (`lang`, `dir`), not guessed.

## 11. Anti-slop rules (binding)

1. No gradients, anywhere, including "subtle" scrims.
2. No purple, violet or indigo, in any state.
3. No card inside a card. Sections are separated by space or a border, not nesting.
4. One icon set, Phosphor Regular. No hand-drawn SVG icons beside it.
5. Tokens only. No arbitrary hex, no arbitrary spacing, no off-scale type.
6. No exclamation marks in any user-facing message.
7. No shadows, glass, blur, 3D, glow or noise textures. Saffron is decoration, never text.
8. No italics, no weight above 600, no body text under 16 px.
9. No pure black (`#000`) or pure white (`#FFF`) surfaces; use the tokens.
10. No emoji in product UI.

## 12. Review checklist

- [ ] Gallery (`/dev/gallery`) checked at 360, 768, 1280 px, light and dark.
- [ ] Urdu RTL at 130% text: no overlap, no clipped descenders.
- [ ] Every status has an icon and a word.
- [ ] Focus ring visible on every control, including inside the sheet.
- [ ] Sheet traps focus, closes on Escape, returns focus to the trigger.
- [ ] No gradients, purple, card-in-card or off-token values in the diff.
- [ ] Fonts load from `app/fonts/` with the network disabled.
