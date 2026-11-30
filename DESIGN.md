# DESIGN.md: Munshi visual system

Source of truth for visuals. Derived from PRD §11.2 and expanded, never contradicted.
If this file and another doc disagree, this file wins on visuals. Implementation lives in
`app/globals.css` (tokens), `app/layout.tsx` (fonts), `app/components/ui/` (components),
`brand/` (marks), `app/dev/gallery` (review surface).

## 1. Principles

0. Theme: **charcoal and sand**, on the 80-20 rule (about 80% sand surface, 20% charcoal). Warm sand, charcoal ink and action, plus one small tertiary accent (ink blue, section 3 "Tertiary accent"). Civic and warm, never a SaaS dashboard.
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

- Motif: a flat quill nib (charcoal `#24221F`) with a sand vent and slit (`#F3ECDF`) and a charcoal
  base stroke. Two colours only. In the app (`Logo.tsx`) both follow the theme tokens. No gradients, no outlines, no shadows.
- Geometry is built from straight edges and circles so it survives at 16 px.
- Clear space on all sides: half the mark's width. Never place the mark on a photo.
- The wordmark is Manrope semibold, tracked -0.2. Do not re-typeset it in another face.
- Marks are SVG only; no raster exports in the repo.

## 3. Colour tokens

Flat fills only. Tokens are the API: components use `bg-sand-100`, never `#EFE7DA`.

### The 80-20 rule (theme: charcoal and sand)

The user asked for a charcoal-and-sand palette on the 80-20 rule. Our reading: **sand is the
~80%** (page, panels, rows, form surfaces, chat bubbles, sheets) and **charcoal the ~20%**
(navbar, footer, primary buttons, text, selected states, key icons). Everything else is minimal.
There is **no teal and no saffron**. One small **tertiary accent** (ink blue, up to about 5-8% of any screen) carries links and current state; focus rings and primary buttons stay charcoal. Only the status colours (ok, check this, missing) survive, always with an icon
and a word, and only on small badges and banners. The sand theme is the **only** default: the OS `prefers-color-scheme` is ignored, so the page is never charcoal. A dark palette exists but applies only when `.dark` or `[data-theme='dark']` is set on `<html>` explicitly (nothing in the UI sets it). In that opt-in dark theme the same split holds with the roles
renamed: the `sand-*` tokens become warm charcoal surfaces (still the 80%), sand becomes the ink
and the action fill, and the navbar is a lighter charcoal step with a hairline border.

**Landing exception (user request, landing page only).** The landing page alternates light and dark sections about 50/50: hero light, then stats dark, problem light, tagline dark, benefits light, how it works dark, coverage light, trust dark, FAQ light, then the charcoal closing band plus footer (one block). The app screens (dashboard, workspace, checklist, next steps, complaint, settings, setup, language picker, legal pages) stay 80-20 sand. Dark sections carry `data-theme='dark'` (the dark tokens are scoped to any element, not only `<html>`) plus `.lp-dark`; the product mock panels sit on them as sand "paper" via `data-theme='light'` (one surface level). Contrast on the dark sections is the Dark column below, measured live: headings 14.0, muted text 7.9, `on-brand` on `brand` 14.0, focus ring 14.0 (all above AA). The floating navbar stays charcoal with its hairline border.

### Light (default)

| Token | Value | Role |
|---|---|---|
| `sand-50` | `#F3ECDF` | Page |
| `sand-100` | `#FAF6EC` | Raised surface: cards, bubbles, sheets |
| `sand-200` | `#E8DEC9` | Hover surface, neutral chip fill, skeleton |
| `sand-300` | `#D2C4A8` | Card borders, dividers (decorative) |
| `stone-500` | `#7A7266` | Input and control borders |
| `charcoal-900` | `#24221F` | Ink: body text, headings, rules |
| `charcoal-800` | `#34312D` | Ink, one step softer |
| `charcoal-600` | `#55504A` | Secondary text, hints, placeholders |
| `paper` | `#FDFAF3` | Input and print surface |
| `brand` / `brand-hover` | `#24221F` / `#3A3732` | Primary button, links, selected state (charcoal) |
| `on-brand` | `#F3ECDF` | Sand label on `brand` |
| `navbar` / `navbar-hover` | `#24221F` / `#3A3732` | Navbar and footer fill; hover and current item |
| `navbar-border` | `#4A463F` | Hairline under the bar, select border, dividers |
| `on-navbar` / `on-navbar-muted` | `#F3ECDF` / `#CFC6B5` | Navbar text and icons; secondary links |
| `ok` / `ok-soft` | `#23653A` / `#E0EDDC` | Confirmed |
| `unsure` / `unsure-soft` | `#855000` / `#FBEAC4` | Please check |
| `missing` / `missing-soft` | `#A22F27` / `#F8DFD8` | Missing or invalid |
| `accent` | `#55504A` | Secondary borders and icons (charcoal-600) |
| `tertiary` / `tertiary-strong` | `#2F5D8A` / `#224A72` | Links, current state, eyebrows, bars (see Tertiary accent) |
| `tertiary-soft` / `on-tertiary` | `#DCE6F0` / `#FAF6EC` | Chip fill (text `tertiary-strong`) / text on a solid tertiary fill |
| `accent-strong` / `focus` | `#24221F` | Accent text and links, 2 px focus ring (sand `on-navbar` inside `.navbar`) |
| `scrim` | `rgb(36 34 31 / 0.55)` | Sheet backdrop |

### Dark (own palette: warm charcoal surfaces, sand ink)

Opt-in only: applied by `.dark` / `[data-theme='dark']` on `<html>`. It is **not** applied automatically from the OS setting.
The same token names are redefined, so components need no `dark:` variants.

| Token | Dark value | Role |
|---|---|---|
| `sand-50` / `100` / `200` / `300` | `#1A1816` / `#232120` / `#2E2B28` / `#433F39` | Page, card, hover, border |
| `stone-500` | `#8C8477` | Control borders |
| `charcoal-900` / `800` / `600` | `#EDE4D3` / `#D9D0BE` / `#B5AC9B` | Sand ink, softer, secondary |
| `paper` | `#1F1D1B` | Input surface |
| `brand` / `brand-hover` / `on-brand` | `#EDE4D3` / `#FAF4E6` / `#1A1816` | Sand action fill, hover, charcoal label |
| `navbar` / `navbar-hover` / `navbar-border` | `#2A2724` / `#3A3631` / `#4A453E` | Charcoal bar, a step above the page, with a border |
| `on-navbar` / `on-navbar-muted` | `#EDE4D3` / `#BDB4A3` | Navbar text; secondary links |
| `ok` / `ok-soft` | `#78C595` / `#1B3326` | Confirmed |
| `unsure` / `unsure-soft` | `#EDB04A` / `#392C14` | Please check |
| `missing` / `missing-soft` | `#EE9188` / `#3E2220` | Missing or invalid |
| `accent` / `accent-strong` / `focus` | `#B5AC9B` / `#EDE4D3` / `#EDE4D3` | Secondary, text, focus |
| `tertiary` / `tertiary-strong` | `#8FB4DC` / `#B3CFEE` | Same roles on dark surfaces (also inside `.navbar` via `tertiary-ondark`) |
| `tertiary-soft` / `on-tertiary` | `#1E2C3B` / `#1A1816` | Chip fill / text on a solid fill |

### Contrast (WCAG ratios, computed; text needs 4.5, UI 3)

| Pair | Light | Dark |
|---|---|---|
| ink (`charcoal-900`) on page / card / sand-200 / paper | 13.5 / 14.7 / 11.9 / 15.2 | 14.0 / 12.7 / 11.1 / 13.3 |
| `charcoal-600` on page / card / sand-200 / paper | 6.8 / 7.4 / 6.0 / 7.7 | 7.9 / 7.1 / 6.3 / 7.5 |
| `on-brand` on `brand` (hover) | 13.5 (10.1) | 14.0 (16.1) |
| `on-navbar` on `navbar` (hover) | 13.5 (10.1) | 11.8 (9.5) |
| `on-navbar-muted` on `navbar` (hover) | 9.4 (7.0) | 7.2 (5.8) |
| `stone-500` on page / card / paper / sand-200 (UI, 3:1) | 4.0 / 4.4 / 4.6 / 3.6 | 4.8 / 4.3 / 4.5 / 3.8 |
| focus ring on page (3:1) | 13.5 | 14.0 |
| focus ring (`on-navbar`) on `navbar` | 13.5 | 11.8 |
| `ok` on its soft / on page | 5.8 / 6.0 | 6.6 / 8.6 |
| `unsure` on its soft / on page | 5.6 / 5.7 | 7.1 / 9.2 |
| `missing` on its soft / on page | 5.6 / 6.0 | 6.2 / 7.6 |
| `tertiary` on page / card / sand-200 / paper | 5.9 / 6.4 / 5.2 / 6.6 | 8.2 / 7.4 / 6.5 / 7.8 |
| `tertiary` on its soft fill / `tertiary-strong` on soft | 5.4 / 7.3 | 6.6 / 8.8 |
| `on-tertiary` on `tertiary` (solid fill) | 6.4 | 8.2 |
| `tertiary` on navbar (`#24221F` / `#2A2724` / hover `#3A3631`), dark variant | 7.4 / 6.9 / 5.6 | same |
| navbar edge against page (shape) | 13.5 | 1.2 plus a 1.9 border |

`sand-300` and `navbar-border` are decorative hairlines (1.5 to 1.9); controls use `stone-500`.

### Tertiary accent

A calm civic ink blue, a small third voice beside charcoal and sand. Hue kept at the proposed `#2F5D8A`. It is never a status colour (ok green, check amber, missing red keep icon and word), never purple, never a large background, never a gradient, and never replaces a charcoal primary button or the focus ring. Target: at most about 5-8% of visible area on any screen. Dark surfaces (the dark theme, the landing dark sections, `.navbar`) use the lighter variants above under the same token names.

Roles: text links (underline, 4 px offset, hover `tertiary-strong`); current state (app nav underline, landing nav underline, selected summary filter, checked checkbox, checklist progress fill, chat step-trail ticks, `in_progress` badge, latest timeline event icon, the "New" field marker); small editorial details (landing eyebrow numbers and hairline, the hero "Matched" chip, "Sample" tag, waveform bars in the hero and the composer, listening ring and dots, info banner icon, next-steps channel icons and step numbers).

### App backdrop: 1-bit dither
Every screen except the landing page sits on a static, ordered (Bayer 4x4) dither in the `sand-200` token over the `sand-50` page (`app/components/shell/AppBackdrop.tsx`, `backdrop.css`). Dots are 2 px, tile 8 px, drawn as an SVG mask over a flat token colour, so the dark theme follows the tokens. Density changes only in **stepped zones**: 0, 6.25, 12.5 and 25 percent coverage, as nested crisp-edged polygons that differ per screen family (`data-variant`: welcome, home, work, read). Never a smooth gradient, never animated. Content sits on `.panel` (paper surface, one level, hairline rows inside) with the dither visible around it. Text outside panels is checked against `sand-200`, the darker dot colour: charcoal-900 11.9:1, charcoal-600 6.0:1. Hidden in print. It is not a named view-transition layer (that would paint over the new screen).

### Navbar spec

Charcoal in both themes (`.navbar` in `globals.css`: `navbar` fill, `on-navbar` text, 1 px
`navbar-border` underneath), the same bar in the app header, the landing nav and the footer.
Nav buttons are 48 px, text and icons `on-navbar`, hover and current page `navbar-hover`, the
underline grows from the centre in `currentColor`. The focus ring is sand with a 2 px offset
(`--color-focus` is redefined to `on-navbar` inside the bar). The language select is a bordered
charcoal field with sand text. The Logo takes `onDark`, which swaps its two colours (sand nib,
charcoal vent). The landing bar is a solid charcoal bar that floats 16 px off the top edge, centred and sized to its content (full width on phones), 16 px outer radius with 12 px controls, no blur. It condenses (scale and lift, transform only) once the page scrolls; its "Start" button is sand. Below 768 px the toggle opens a full height charcoal panel whose links rise 24 px while fading in, 60 ms apart (compressed so the sequence ends by 400 ms).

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
Body copy is never below 16 px. Nothing heavier than semibold (600), with one recorded exception: the landing hero Heading 1 is bold (700), by the owner's request. Nothing else is above 600. No italics anywhere;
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

Landing text styles (`app/components/landing/type.css`, from the landing-page-design skill): `heading-1` to `heading-6`, `title-1` to `title-5`, `body-1` to `body-7`, `button-lg/md/sm/xsm`, `caption-1` to `caption-5`, each defined once on Tailwind scale steps. Headings step down one scale step on phones. `body-7` (18/28 regular) is a project addition for lead text. Heading 1 is bold (700), the only exception to the weight ceiling.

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
  hover), language select. 72 px tall, charcoal `.navbar` (see Navbar spec), not sticky. Wordmark hides under 25 rem when nav shows.
- **PageTitle**: charcoal rule (48 x 4 px), h1, one intro line. Used on Setup; the form panel repeats the rule.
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
