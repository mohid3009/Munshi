# Fonts

Self-hosted variable woff2 files. Committed so `docker compose up` and the Docker build
work with no network. Loaded through `next/font/local` in `app/layout.tsx`.

| File | Family | Axis | Subset | CSS var |
|---|---|---|---|---|
| `manrope-latin.woff2` | Manrope | 200-800 | latin | `--font-latin` |
| `noto-sans-devanagari.woff2` | Noto Sans Devanagari | 100-900 | devanagari | `--font-devanagari` |
| `noto-nastaliq-urdu.woff2` | Noto Nastaliq Urdu | 400-700 | arabic | `--font-urdu` |
| `noto-sans-tamil.woff2` | Noto Sans Tamil | 100-900 | tamil | `--font-tamil` |

All four are licensed under the SIL Open Font License 1.1, which permits bundling and
self-hosting. Source: Google Fonts (`fonts.google.com`), fetched once from the css2
stylesheet with a desktop Chrome user agent. Do not replace these with `next/font/google`:
the build must not need the network, and the browser must never call Google.

Latin digits and punctuation stay in Manrope; the script faces are fallbacks after it in
the CSS stacks in `app/globals.css`.

To refresh a file: request `https://fonts.googleapis.com/css2?family=<Family>:wght@<range>`
with a browser user agent, take the `woff2` URL for the subset above, and overwrite the
matching file. Keep the axis range and the `weight` value in `app/layout.tsx` in sync.
