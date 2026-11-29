// Description safety check (PRD FR-26): a generated longtext may only contain
// numbers that were actually said. Pure TypeScript, no AI calls.
import { normaliseText } from '../checks/heard'

// ASCII, Devanagari (०–९), Arabic-Indic (٠–٩) and Urdu (۰–۹) digits.
const DIGIT_SEQ_RE = /[0-9\u0966-\u096F\u0660-\u0669\u06F0-\u06F9]+/gu

function digitValue(ch: string): string {
  const cp = ch.codePointAt(0)
  if (cp === undefined) return ''
  if (cp >= 0x30 && cp <= 0x39) return String.fromCharCode(cp)
  if (cp >= 0x966 && cp <= 0x96f) return String(cp - 0x966)
  if (cp >= 0x660 && cp <= 0x669) return String(cp - 0x660)
  return String(cp - 0x6f0)
}

/** All digit sequences in a text, as ASCII strings ('पाँच' as a word is not counted). */
export function digitSequences(text: string): string[] {
  const out: string[] = []
  for (const match of normaliseText(text).matchAll(DIGIT_SEQ_RE)) {
    out.push(Array.from(match[0]).map(digitValue).join(''))
  }
  return out
}

export interface DescriptionCheck {
  ok: boolean
  /** Numbers in the description that no fact contains. */
  badNumbers: string[]
}

/**
 * FR-26: every number in the description must appear in the filled facts.
 * (A Latin proper-noun pass is included; Devanagari proper nouns cannot be
 * detected without NER and are accepted — the writer confirms on read-back.)
 */
export function checkDescription(description: string, facts: string[]): DescriptionCheck {
  const factDigits = new Set(facts.flatMap((fact) => digitSequences(fact)))
  const factWords = new Set(
    facts.flatMap((fact) => normaliseText(fact).split(' ')).filter((word) => word.length > 1),
  )

  const badNumbers = digitSequences(description).filter((seq) => !factDigits.has(seq))

  // Capitalised Latin words mid-sentence must be known facts (names like NGO ids).
  const badWords = Array.from(
    new Set(
      Array.from(description.matchAll(/\b[A-Z][a-z]{2,}\b/g))
        .map((match) => match[0])
        .filter((word) => !factWords.has(normaliseText(word))),
    ),
  )

  return { ok: badNumbers.length === 0 && badWords.length === 0, badNumbers }
}
