// Description safety check (PRD FR-26): a generated longtext may only contain
// numbers that were actually said. Pure TypeScript, no AI calls.
import { normaliseText } from '../checks/heard'
import { TAMIL_DIGIT_WORDS, TAMIL_MULTI_WORDS } from '../checks/numbers'

// ASCII, Devanagari (०–९), Arabic-Indic (٠–٩), Urdu (۰–۹) and Tamil (௦–௯) digits.
const DIGIT_SEQ_RE = /[0-9\u0966-\u096F\u0660-\u0669\u06F0-\u06F9\u0BE6-\u0BEF]+/gu

function digitValue(ch: string): string {
  const cp = ch.codePointAt(0)
  if (cp === undefined) return ''
  if (cp >= 0x30 && cp <= 0x39) return String.fromCharCode(cp)
  if (cp >= 0x966 && cp <= 0x96f) return String(cp - 0x966)
  if (cp >= 0x660 && cp <= 0x669) return String(cp - 0x660)
  if (cp >= 0xbe6 && cp <= 0xbef) return String(cp - 0xbe6)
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

const TAMIL_NUMBER_WORDS: Record<string, string> = { ...TAMIL_DIGIT_WORDS, ...TAMIL_MULTI_WORDS }

function words(text: string): string[] {
  return normaliseText(text).split(/[^\p{L}\p{M}]+/u).filter(Boolean)
}

/**
 * Tamil number words in a text, with their value. Whole words only: a suffix
 * form such as மூன்றாவது is not counted, and ஒரு ("a") is never a number.
 * ponytail: exact-word list, compounds like இருபத்தைந்து are missed; add a
 * Tamil number parser if real descriptions use them.
 */
export function tamilNumberWords(text: string): { word: string; value: string }[] {
  return words(text).flatMap((word) => {
    const value = TAMIL_NUMBER_WORDS[word]
    return value === undefined ? [] : [{ word, value }]
  })
}

export interface DescriptionCheck {
  ok: boolean
  /** Numbers in the description that no fact contains. */
  badNumbers: string[]
}

/**
 * FR-26: every digit sequence in the description (any supported script) must
 * appear in the filled facts. Tamil number words are an added check: a word
 * is fine when the facts or the dictated text (`said`) hold the same word or
 * its value, since a letter has no field that stores "3 days".
 * (A Latin proper-noun pass is included; Devanagari and Tamil proper nouns
 * cannot be detected without NER and are accepted — the writer confirms on
 * read-back.)
 */
export function checkDescription(description: string, facts: string[], said = ''): DescriptionCheck {
  const factDigits = new Set(facts.flatMap((fact) => digitSequences(fact)))
  const factWordList = facts.flatMap(words)
  // Space-split words plus letter runs, so "Ramesh-க்கு" in a Tamil fact still knows "ramesh".
  const factWords = new Set(
    [...facts.flatMap((fact) => normaliseText(fact).split(' ')), ...factWordList].filter((word) => word.length > 1),
  )

  const sources = [...facts, said]
  const saidValues = new Set(sources.flatMap((s) => [...digitSequences(s), ...tamilNumberWords(s).map((hit) => hit.value)]))
  const saidWords = new Set(sources.flatMap(words))

  const badNumbers = [
    ...digitSequences(description).filter((seq) => !factDigits.has(seq)),
    ...tamilNumberWords(description)
      // ஆறு is also "river": a word that was said is never an invented number.
      .filter((hit) => !saidValues.has(hit.value) && !saidWords.has(hit.word))
      .map((hit) => hit.word),
  ]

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
