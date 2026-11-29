// Text normalisation for the server checks (PRD FR-17, 9.6 step 2).
// Pure TypeScript: no React, no Node APIs.

const ZERO_WIDTH_RE = /[\u200B\u200C\u200D\u2060\uFEFF]/g
const SPACE_LIKE_RE = /[\u00A0\u2007\u2008\u2009\u200A\u202F\u205F]/g
const SINGLE_QUOTES_RE = /[\u2018\u2019\u201A\u201B\u2039\u203A]/g
const DOUBLE_QUOTES_RE = /[\u201C\u201D\u201E\u201F\u00AB\u00BB]/g
const DASHES_RE = /[\u2012\u2013\u2014\u2015\u2212]/g
const WHITESPACE_RE = /\s+/g

/**
 * Normalise free text for comparison: NFKC-compose (so decomposed Devanagari
 * nukta forms match — U+0958 is a composition exclusion, NFC alone would not
 * unify it; NFKC also folds full-width digits into ASCII), strip zero-width
 * marks, unify typographic quotes/dashes/non-breaking spaces, lowercase,
 * collapse whitespace.
 */
export function normaliseText(text: string): string {
  return text
    .normalize('NFKC')
    .replace(ZERO_WIDTH_RE, '')
    .replace(SPACE_LIKE_RE, ' ')
    .replace(SINGLE_QUOTES_RE, "'")
    .replace(DOUBLE_QUOTES_RE, '"')
    .replace(DASHES_RE, '-')
    .toLowerCase()
    .replace(WHITESPACE_RE, ' ')
    .trim()
}

/**
 * True when the normalised `heard` string occurs in the normalised `input`.
 * This is the invented-facts check (PRD FR-17): a value whose source words do
 * not appear in what was actually dictated can never count as verified.
 * An empty `heard` never verifies anything.
 */
export function heardInInput(heard: string, input: string): boolean {
  const normalisedHeard = normaliseText(heard)
  if (normalisedHeard === '') return false
  return normaliseText(input).includes(normalisedHeard)
}
