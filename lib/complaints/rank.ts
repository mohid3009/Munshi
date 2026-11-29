// Keyword ranking of complaint routes: free, offline, no LLM. Used by
// /api/suggest when no AI key is set or the provider fails, and by the client.
// Transparent: the score is the word count of every route keyword found in the
// text, and the reason lists those keywords.
//   Latin keywords (English, Tanglish) match whole words; a plural "s" is allowed,
//   so "fir" never matches "first" and "eb" never matches "web".
//   Tamil-script keywords match as substrings, because Tamil attaches suffixes
//   (மின்சாரமும் still contains மின்சாரம்).
// ponytail: literal keywords only, no stemming or spelling tolerance; the LLM path covers paraphrase.
import { normaliseText } from '../checks/heard'
import { ROUTE_REASON_MAX, type RouteSuggestion, type UiLang } from '../ai/schemas'
import type { ComplaintRoute } from './schema'

export interface RankHit {
  route: ComplaintRoute
  score: number
  matched: string[]
}

const SPLIT_RE = /[^\p{L}\p{M}\p{N}]+/u
const LATIN_RE = /^[a-z0-9 ]+$/

function tokens(text: string): string {
  return normaliseText(text).split(SPLIT_RE).filter(Boolean).join(' ')
}

function matches(padded: string, keyword: string): boolean {
  if (!LATIN_RE.test(keyword)) return padded.includes(keyword)
  return padded.includes(` ${keyword} `) || padded.includes(` ${keyword}s `)
}

export function rankRoutes(text: string, routes: readonly ComplaintRoute[], limit = 3): RankHit[] {
  const body = tokens(text)
  if (!body) return []
  const padded = ` ${body} `
  return routes
    .map((route) => {
      const matched = route.keywords.filter((k) => {
        const kw = tokens(k)
        return kw !== '' && matches(padded, kw)
      })
      const score = matched.reduce((sum, k) => sum + tokens(k).split(' ').length, 0)
      return { route, score, matched }
    })
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

const MATCHED_LABEL: Record<UiLang, string> = { en: 'Matched', ta: 'பொருந்தியவை', hi: 'मिलान' }

/** Score to a 0..1 confidence: 1 word 0.6, 2 words 0.7, ... capped at 0.9. */
export function keywordConfidence(score: number): number {
  return score <= 0 ? 0 : Math.min(90, 50 + 10 * score) / 100
}

export function toRouteSuggestions(hits: RankHit[], uiLang: UiLang = 'en'): RouteSuggestion[] {
  return hits.map((hit) => ({
    routeId: hit.route.id,
    reason: `${MATCHED_LABEL[uiLang]}: ${hit.matched.join(', ')}`.slice(0, ROUTE_REASON_MAX),
    confidence: keywordConfidence(hit.score),
  }))
}
