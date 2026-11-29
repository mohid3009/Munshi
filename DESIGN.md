# DESIGN.md: Munshi visual system

Source of truth for visuals. Derived from PRD §11.2 and expanded, never contradicted.
If this file and another doc disagree, this file wins on visuals. Implementation lives in
`app/globals.css` (tokens), `app/layout.tsx` (fonts), `app/components/ui/` (components),
`brand/` (marks), `app/dev/gallery` (review surface).

## 1. Principles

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

- Motif: a flat quill nib (charcoal-900 `#1F1F1F`) with an accent vent, slit and writing
  stroke (accent `#5D917D`). Two colours only. No gradients, no outlines, no shadows.
- Geometry is built from straight edges and circles so it survives at 16 px.
- Clear space on all sides: half the mark's width. Never place the mark on a photo.
- The wordmark is Manrope semibold, tracked -0.2. Do not re-typeset it in another face.
- Marks are SVG only; no raster exports in the repo.

## 3. Colour tokens

Flat fills only. Tokens are the API: components use `bg-sand-100`, never `#EFE7DA`.

### Light (default)

| Token | Value | Role |
|---|---|---|
| `sand-50` | `#F7F3EC` | Page background |
| `sand-100` | `#EFE7DA` | Cards, banners, chips (neutral) |
| `sand-200` | `#E5DACA` | Hover surface, neutral chip fill |
| `sand-300` | `#D9CBB4` | Card and divider borders |
| `stone-500` | `#7A7268` | Input borders (3:1 on sand and paper) |
| `charcoal-900` | `#1F1F1F` | Body text, primary button |
| `charcoal-800` | `#33302B` | Primary button hover |
| `charcoal-600` | `#4A4640` | Secondary text, hints, placeholders |
| `paper` | `#FFFCF6` | Input and print surface |
| `ok` / `ok-soft` | `#2E6B3F` / `#E3EEE4` | Confirmed |
| `unsure` / `unsure-soft` | `#8A5A00` / `#F6EBD3` | Please check |
| `missing` / `missing-soft` | `#A3362B` / `#F6E1DD` | Missing or invalid |
| `accent` | `#5D917D` | Brand mark, decorative fills, large graphics |
| `accent-strong` | `#3F6E5C` | Accent text and links (5.3:1 on sand-50) |
| `focus` | `#3F6E5C` | 2 px focus ring |
| `scrim` | `rgb(31 31 31 / 0.55)` | Sheet backdrop |

Measured: charcoal-900 on sand-50 is 14.9:1; charcoal-600 on sand-50 is 8.5:1;
`ok` on `ok-soft` is 5.3:1; `unsure` on `unsure-soft` 5.0:1; `missing` on `missing-soft`
5.4:1. `accent` on sand is 3.3:1, so it is **not** used for body text.

### Dark (derived; warm, not blue-black)

Applied by `prefers-color-scheme: dark`, or `.dark` / `[data-theme='dark']` on `<html>`.
The same token names invert, so components need no `dark:` variants.

| Token | Dark value | Role |
|---|---|---|
| `sand-50` | `#16130F` | Page |
| `sand-100` | `#221E19` | Cards |
| `sand-200` | `#2B261F` | Hover |
| `sand-300` | `#3A342B` | Borders |
| `stone-500` | `#7A7268` | Input borders (3.5:1 on dark card) |
| `charcoal-900` | `#F2ECE1` | Body text (15.8:1 on page) |
| `charcoal-800` | `#DCD5C9` | Primary hover |
| `charcoal-600` | `#C4BAA9` | Secondary text (9.6:1) |
| `paper` | `#1B1814` | Input surface |
| `ok` / `ok-soft` | `#6FBF8B` / `#1E3527` | Brightened status |
| `unsure` / `unsure-soft` | `#E0A93A` / `#3A2F17` | Brightened status |
| `missing` / `missing-soft` | `#E98A80` / `#3D211D` | Brightened status |
| `accent` | `#7FB49E` | Brand |
| `accent-strong` | `#9AC7B2` | Accent text (7.9:1) |
| `focus` | `#9AC7B2` | Focus ring (9.9:1) |
| `scrim` | `rgb(8 7 6 / 0.7)` | Sheet backdrop |

Every dark pair above is AA for its role. Primary buttons invert automatically:
`charcoal-900` fill with `sand-50` label (light on dark becomes dark on light).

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
| `text-display` | 36 / 44 | Language picker heading, print title |
| `text-h1` | 30 / 38 | Screen title |
| `text-h2` | 24 / 32 | Section title |
| `text-h3` | 20 / 28 | Card title, sheet title |
| `text-body-lg` | 18 / 28 | Story box, Munshi reply |
| `text-body` | 16 / 26 | Field values, banners, body |
| `text-label` | 14 / 20 | Field labels, hints, chips |
| `text-meta` | 12 / 18 | Timestamps only, never field content |

Nastaliq needs extra leading: `:lang(ur)` uses line-height 2.1 and `text-end` in RTL.
Devanagari keeps default leading; do not tighten below 1.4 or matras clip.
Latin tracking is `-0.01em` on display and h1 only.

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

- Easing: `cubic-bezier(0.22, 1, 0.36, 1)` (`ease-munshi`), 300-500 ms.
- Animate **transform and opacity only**. Never height, width, top, left, or colour alone.
- Active press: `scale(0.98)`. Sheet: 16 px rise plus fade, 360 ms.
- Reduced motion: movement is replaced by a 200 ms fade; no travel, no bounce, no spin.
- No looping decorative animation. The only permitted loop is the loading spinner.

## 7. States

| State | Treatment |
|---|---|
| Hover | Surface moves one step: `sand-100` → `sand-200`; primary → `charcoal-800` |
| Active | `scale(0.98)`, 300 ms |
| Focus | 2 px `focus` ring, 2 px offset, on every interactive element |
| Disabled | 60% opacity, no pointer events, still labelled |
| Loading | Label kept, spinner replaces the leading icon, `aria-busy="true"` |
| Error | `missing` border plus inline text under the field, `role="alert"` |
| Empty | Composed sentence plus the next action, never a bare icon |
| Skeleton | Blocks shaped like the form rows, opacity pulse only |

## 8. Components (`app/components/ui/`)

All are client components, typed, tokenised, and take their copy from props.

- **Button**: `primary` (one per screen), `secondary`, `ghost`. `min-h-12`, `rounded-lg`,
  `px-6`, semibold 16, active scale .98, `loading` and `block` flags.
- **Input**: `label` is required; optional `hint`, `error`, `id`. 48 px tall, `paper` fill,
  `stone-500` border, 3:1 minimum, error sets `aria-invalid` and `aria-describedby`.
- **Chip**: `ok | unsure | missing | neutral`. Phosphor icon at 16 px plus a word. No
  icon-only status.
- **Banner**: `info | success | error | offline`. `error` is `role="alert"`; the rest are
  `role="status"` with `aria-live="polite"`. Optional title and trailing action.
- **Sheet**: bottom sheet below 768 px, floating side panel above; `role="dialog"`,
  `aria-modal`, focus trap, Escape and backdrop close, focus restored on exit.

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
7. No shadows, glass, blur, 3D, glow or noise textures.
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
