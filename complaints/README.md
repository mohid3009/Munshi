# Complaint routes

One JSON file per route in `complaints/tn/`, validated by `lib/complaints/schema.ts` and `tests/complaints.schema.test.ts`. New routes start `verified: false` and `translationReviewed: false`; a person updates those flags after reviewing the source and translations. The current routes are source-verified; translations remain unreviewed. Nothing here holds citizen data.

## Gather evidence (scraper)

```
node scripts/scrape-forms.mjs <https-url> [<url> ...] [--out complaints/_draft/<name>.json]
```

- Run by a person, on demand. The app never calls it.
- Reads `robots.txt` first and skips disallowed paths. Honours `Crawl-delay`. Waits at least 2 s between requests and stops after 20 requests per run (robots.txt fetches count).
- Writes drafts only to `complaints/_draft/`. Drafts hold raw evidence (title, headings, list items, links, phones, emails, keyword snippets) and are never loaded by the app. `complaints/_draft/` is not in `.gitignore` yet: add it, or do not commit drafts.

## Review checklist (draft to route)

1. Open the page yourself. Is it the department's own page (`.gov.in`, `.nic.in`, or an organisation of record listed in the test)?
2. Copy a phone, email or URL only if the page labels it for this purpose. No page, no value.
3. Fill `documents` and `requiredDetails` only from what the page states. If it lists none, use `[]` and say so in `source.notes`.
4. Paraphrase in a line or two. Do not copy long passages; the URL is the citation.
5. Set `source.url` to the exact page, `retrievedAt` to the date you read it, and `notes` to what came from where and what is missing.
6. Draft Tamil and Hindi. Leave `translationReviewed: false` until a fluent speaker checks it.
7. Add the file to the import list in `lib/complaints/index.ts`, then run `npx vitest run`.

## Flipping `verified`

Set `source.verified: true` only after a person has checked every channel, number, step and document in the file against the official page (or office) on a stated date, and updated `retrievedAt`. Then relax the "never claims verification" test for that route id in the same commit, with the reviewer's name in the commit message. The same applies to `translationReviewed`.
