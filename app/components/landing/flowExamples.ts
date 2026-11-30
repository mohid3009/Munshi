// The three hero examples. The sentences are made up (labelled "Sample" on screen); everything
// the animation then shows about them is read from the catalogue and the real keyword ranker,
// so nothing in the result row is typed by hand.
import { COMPLAINT_ROUTES, rankRoutes } from '../../../lib/complaints'
import type { Locales } from '../../../lib/i18n'

export const FLOW_SENTENCES = [
  'current illa, bill thappa vandhirukku',
  'ration card name correction',
  'no drinking water supply in our street for three days',
] as const

export interface FlowExample {
  text: string
  routeId: string
  title: string
  authority: string
  matched: string[]
}

export function buildFlowExamples(lang: Locales): FlowExample[] {
  const out: FlowExample[] = []
  for (const text of FLOW_SENTENCES) {
    const hit = rankRoutes(text, COMPLAINT_ROUTES, 1)[0]
    if (!hit) continue
    out.push({
      text,
      routeId: hit.route.id,
      title: hit.route.titles[lang],
      authority: hit.route.authority.name[lang],
      matched: hit.matched,
    })
  }
  return out
}
