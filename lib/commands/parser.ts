// Command parser (PRD 9.4, FR-10): runs locally, before any AI call.
// Pure TypeScript: no React, no Node APIs.
import { normaliseText } from '../checks/heard'

export type CommandIntent = 'yes' | 'no' | 'print' | 'new' | 'changeForm' | 'undo' | 'stop'

/**
 * - a whole-input command phrase → its CommandIntent;
 * - "no" followed by more words → { intent: 'correction' } (sent to /api/fill);
 * - anything else → null (not a command; goes to the AI).
 */
export type ParsedCommand = CommandIntent | { intent: 'correction' } | null

// \p{M} matters: Devanagari vowel signs (matras) are marks, so without it
// 'जी' would be torn into two tokens and no Devanagari command would match.
const TOKEN_SPLIT_RE = /[^\p{L}\p{M}\p{N}]+/u

function tokensOf(raw: string): string[] {
  return normaliseText(raw)
    .split(TOKEN_SPLIT_RE)
    .filter((token) => token !== '')
}

// Single tokens that can only mean yes or no. Compared as whole tokens, so
// "north" is not "no" and "hanuman" is not "haan".
const YES_SINGLE = new Set(
  ['haan', 'haanji', 'ha', 'ji', 'sahi', 'theek', 'yes', 'हाँ', 'हां', 'जी', 'सही', 'ठीक', 'جی', 'ہاں'].map(
    (word) => normaliseText(word),
  ),
)
const NO_SINGLE = new Set(
  ['nahi', 'nahin', 'galat', 'no', 'नहीं', 'गलत', 'نہیں', 'غلط'].map((word) =>
    normaliseText(word),
  ),
)

// Multi-token phrases, matched on the whole normalised input only. Every row
// of the PRD 9.4 table is covered for Roman, Devanagari and Urdu script.
const PHRASE_TABLE: Array<{ intent: CommandIntent; tokens: string[] }> = [
  { intent: 'yes', tokens: ['sahi', 'hai'] },
  { intent: 'yes', tokens: ['theek', 'hai'] },
  { intent: 'yes', tokens: ['sahi', 'hai', 'ji'] },
  { intent: 'yes', tokens: ['theek', 'hai', 'ji'] },
  { intent: 'yes', tokens: ['सही', 'है'] },
  { intent: 'yes', tokens: ['ठीक', 'है'] },
  { intent: 'yes', tokens: ['सही', 'है', 'जी'] },
  { intent: 'yes', tokens: ['ठीक', 'है', 'जी'] },
  { intent: 'yes', tokens: ['صحیح', 'ہے'] },

  { intent: 'print', tokens: ['print', 'karo'] },
  { intent: 'print', tokens: ['chhaap', 'do'] },
  { intent: 'print', tokens: ['प्रिंट', 'करो'] },
  { intent: 'print', tokens: ['छाप', 'दो'] },
  { intent: 'print', tokens: ['پرنٹ', 'کرو'] },

  { intent: 'new', tokens: ['naya'] },
  { intent: 'new', tokens: ['agla'] },
  { intent: 'new', tokens: ['नया'] },
  { intent: 'new', tokens: ['अगला'] },
  { intent: 'new', tokens: ['نیا'] },
  { intent: 'new', tokens: ['اگلا'] },

  { intent: 'changeForm', tokens: ['form', 'badlo'] },
  { intent: 'changeForm', tokens: ['doosra', 'form'] },
  { intent: 'changeForm', tokens: ['फ़ॉर्म', 'बदलो'] },
  { intent: 'changeForm', tokens: ['दूसरा', 'फ़ॉर्म'] },

  { intent: 'undo', tokens: ['wapas', 'karo'] },
  { intent: 'undo', tokens: ['pichla', 'hatao'] },
  { intent: 'undo', tokens: ['undo'] },
  { intent: 'undo', tokens: ['वापस', 'करो'] },
  { intent: 'undo', tokens: ['पिछला', 'हटाओ'] },

  { intent: 'stop', tokens: ['ruko'] },
  { intent: 'stop', tokens: ['chup'] },
  { intent: 'stop', tokens: ['bas'] },
  { intent: 'stop', tokens: ['रुको'] },
  { intent: 'stop', tokens: ['चुप'] },
  { intent: 'stop', tokens: ['बस'] },
  { intent: 'stop', tokens: ['روکو'] },
  { intent: 'stop', tokens: ['بس'] },
]

const PHRASES = PHRASE_TABLE.map(({ intent, tokens }) => ({
  intent,
  tokens: tokens.map((token) => normaliseText(token)),
}))

/**
 * Parse a dictation as a command (PRD 9.4). The whole normalised input must
 * match a command; a "no" word followed by more words is a correction; yes/no
 * words mixed together without any other content count as "no" (the safe
 * direction — asks again). Everything else returns null and goes to the AI.
 */
export function parseCommand(raw: string): ParsedCommand {
  const tokens = tokensOf(raw)
  if (tokens.length === 0) return null

  // The verbal copula (hai/है/ہے) is a connector, not a command: "theek hai ji
  // haan" is an emphatic yes, but a bare "hai" decides nothing and stays null.
  const isConnector = (token: string) => token === 'hai' || token === 'है' || token === 'ہے'

  if (tokens.every((token) => YES_SINGLE.has(token) || isConnector(token)) &&
      tokens.some((token) => YES_SINGLE.has(token))) {
    return 'yes'
  }
  if (tokens.every((token) => NO_SINGLE.has(token))) return 'no'
  // "ji nahi", "haan nahi": only yes/no words with a no among them → no.
  if (
    tokens.some((token) => NO_SINGLE.has(token)) &&
    tokens.every((token) => YES_SINGLE.has(token) || NO_SINGLE.has(token))
  ) {
    return 'no'
  }

  for (const phrase of PHRASES) {
    if (phrase.tokens.length === tokens.length && phrase.tokens.every((t, i) => t === tokens[i])) {
      return phrase.intent
    }
  }

  // "no" followed by more words is a correction (PRD 9.4).
  if (NO_SINGLE.has(tokens[0])) return { intent: 'correction' }

  return null
}
