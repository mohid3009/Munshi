// Number normalisation for the server checks (PRD FR-18, 9.6 step 3).
// Converts ASCII/Devanagari/Urdu digit characters and Hindi/Urdu number words
// (Roman transliteration plus both scripts) into one ASCII digit string.
// Pure TypeScript: no React, no Node APIs.
import { normaliseText } from './heard'

/** Tamil number words, formal and spoken forms (Tamil form language). Exact words only. */
export const TAMIL_DIGIT_WORDS: Record<string, string> = {
  'பூஜ்ஜியம்': '0', 'பூஜ்யம்': '0', 'சுழியம்': '0', 'ஜீரோ': '0',
  'ஒன்று': '1', 'ஒண்ணு': '1', 'இரண்டு': '2', 'ரெண்டு': '2', 'மூன்று': '3', 'மூணு': '3',
  'நான்கு': '4', 'நாலு': '4', 'ஐந்து': '5', 'அஞ்சு': '5', 'ஆறு': '6', 'ஏழு': '7',
  'எட்டு': '8', 'ஒன்பது': '9', 'ஒம்பது': '9',
}

export const TAMIL_MULTI_WORDS: Record<string, string> = {
  'பத்து': '10', 'பதினொன்று': '11', 'பன்னிரண்டு': '12', 'பதின்மூன்று': '13', 'பதினான்கு': '14',
  'பதினைந்து': '15', 'பதினாறு': '16', 'பதினேழு': '17', 'பதினெட்டு': '18', 'பத்தொன்பது': '19',
  'இருபது': '20', 'ஐம்பது': '50', 'நூறு': '100',
}

/** Words that each contribute exactly one digit; runs of these are concatenated (ID read-out). */
const DIGIT_WORDS: Record<string, string> = {
  // Roman transliteration
  shunya: '0', zer: '0', sifar: '0',
  ek: '1', do: '2', teen: '3',
  chaar: '4', char: '4', paanch: '5', panch: '5',
  chhe: '6', che: '6', saat: '7', aath: '8', nau: '9',
  // Devanagari (FR-18: Hindi number words)
  'शून्य': '0', 'एक': '1', 'दो': '2', 'तीन': '3', 'चार': '4', 'पाँच': '5', 'पांच': '5',
  'छह': '6', 'छे': '6', 'सात': '7', 'आठ': '8', 'नौ': '9',
  // Urdu script (FR-18: Urdu number words)
  'صفر': '0', 'ایک': '1', 'دو': '2', 'تین': '3', 'چار': '4', 'پانچ': '5', 'چھ': '6',
  'سات': '7', 'آٹھ': '8', 'نو': '9',
  ...TAMIL_DIGIT_WORDS,
}

/** Words that stand for a whole number (10, 11, …, 20, 50, 100). */
const MULTI_WORDS: Record<string, string> = {
  // Roman transliteration
  das: '10', dus: '10', giyarah: '11', gyarah: '11', barah: '12', terah: '13',
  chaudah: '14', pandrah: '15', solah: '16', satrah: '17', atharah: '18',
  unnees: '19', bees: '20', pachas: '50', sau: '100',
  // Devanagari
  'दस': '10', 'ग्यारह': '11', 'गियारह': '11', 'बारह': '12', 'तेरह': '13', 'चौदह': '14',
  'पंद्रह': '15', 'सोलह': '16', 'सत्रह': '17', 'अठारह': '18', 'उन्नीस': '19', 'बीस': '20',
  'पचास': '50', 'सौ': '100',
  // Urdu script
  'دس': '10', 'گیارہ': '11', 'بارہ': '12', 'تیرہ': '13', 'چودہ': '14', 'پندرہ': '15',
  'سولہ': '16', 'سترہ': '17', 'اٹھارہ': '18', 'انیس': '19', 'بیس': '20', 'پچاس': '50',
  'سو': '100',
  ...TAMIL_MULTI_WORDS,
}

const DIGIT_CHARS = '0-9\u0966-\u096F\u0660-\u0669\u06F0-\u06F9\u0BE6-\u0BEF' // ASCII, Devanagari, Arabic-Indic, Urdu, Tamil
const SEPARATOR_JOIN_RE = new RegExp(`([${DIGIT_CHARS}])[\\s,]+(?=[${DIGIT_CHARS}])`, 'gu')
const NUM_TOKEN_RE = new RegExp(`^[${DIGIT_CHARS}]+$`, 'u')
const TOKEN_RE = new RegExp(`[\\p{L}\\p{M}]+|[${DIGIT_CHARS}]+`, 'gu')

function digitValue(ch: string): string {
  const cp = ch.codePointAt(0)
  if (cp === undefined) return ''
  if (cp >= 0x30 && cp <= 0x39) return String.fromCharCode(cp) // ASCII
  if (cp >= 0x966 && cp <= 0x96f) return String(cp - 0x966) // Devanagari ०–९
  if (cp >= 0x660 && cp <= 0x669) return String(cp - 0x660) // Arabic-Indic ٠–٩
  if (cp >= 0xbe6 && cp <= 0xbef) return String(cp - 0xbe6) // Tamil ௦–௯
  return String(cp - 0x6f0) // Urdu ۰–۹ (U+06F0–U+06F9)
}

type Token = { kind: 'num'; digits: string } | { kind: 'word'; text: string }

function tokenise(raw: string): Token[] {
  let text = normaliseText(raw)
  // Strip spaces/commas/newlines that sit between two digit characters (PRD FR-18).
  let previous: string
  do {
    previous = text
    text = text.replace(SEPARATOR_JOIN_RE, '$1')
  } while (text !== previous)

  const tokens: Token[] = []
  for (const match of text.matchAll(TOKEN_RE)) {
    const token = match[0]
    if (NUM_TOKEN_RE.test(token)) {
      tokens.push({ kind: 'num', digits: Array.from(token).map(digitValue).join('') })
    } else {
      tokens.push({ kind: 'word', text: token })
    }
  }
  return tokens
}

/**
 * Convert a spoken or typed value to an ASCII digit string, or null when no
 * digit material is present.
 *
 * Rules (WP3 brief): runs of digit characters and single-digit number words
 * (0–9) are concatenated digit by digit, so "nau aath saat…" → "987…".
 * Multi-digit words (das, bees, pachas, sau, …) always render their full
 * number — whether they belong to an ID sequence is not distinguishable, the
 * caller decides via the length check. Unknown words break the run: the first
 * completed run is returned. When several numbers appear in one string, the
 * first run wins; the caller (server checks) decides whether it fits the
 * intended field.
 */
export function toDigits(raw: string): string | null {
  let current: string | null = null
  for (const token of tokenise(raw)) {
    if (token.kind === 'num') {
      current = (current ?? '') + token.digits
      continue
    }
    const single = DIGIT_WORDS[token.text]
    if (single !== undefined) {
      current = (current ?? '') + single
      continue
    }
    const multi = MULTI_WORDS[token.text]
    if (multi !== undefined) {
      current = (current ?? '') + multi
      continue
    }
    // Unknown word breaks the run: return what completed (caller decides).
    if (current !== null) return current
  }
  return current
}

/**
 * True when `value` is a non-empty ASCII digit string of exactly `expected`
 * characters (PRD FR-18: mobile 10, Aadhaar 12, others per form).
 */
export function lengthOk(value: string, expected: number): boolean {
  return /^[0-9]+$/.test(value) && value.length === expected
}
