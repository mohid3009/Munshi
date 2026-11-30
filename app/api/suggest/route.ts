// POST /api/suggest (PRD 9.5, 9.7, FR-12, FR-13): top 3 complaint ROUTES.
// Order: the model (when a key is set) -> server checks; on any provider
// failure, or with no key, the free keyword ranker (lib/complaints/rank.ts).
// Stateless: no request bodies are logged, nothing is stored.
import { z } from 'zod'
import { completeJson } from '../../../lib/ai/providers'
import { SUGGEST_MAX_TOKENS, suggestSystem } from '../../../lib/ai/prompts'
import { findFixture } from '../../../lib/ai/fixtures'
import {
  ROUTE_REASON_MAX,
  SuggestPayloadSchema,
  SuggestRequestSchema,
  SuggestResponseSchema,
  type RouteSuggestion,
  type SuggestPayload,
  type SuggestResponse,
  type SuggestSource,
  type Suggestion,
  type UiLang,
} from '../../../lib/ai/schemas'
import { formForRoute, getRoute, suggestRoutesLocally } from '../../../lib/complaints'
import { jsonError } from '../../../lib/http/api'
import { clientIp, rateLimit } from '../../../lib/http/rateLimit'

function makeRequestId(): string {
  return `r_${crypto.randomUUID().slice(0, 8)}`
}

/** Catalogue ids only (unknown dropped, never invented), deduplicated, clamped, capped, best first. */
function sanitiseRoutes(raw: SuggestPayload['routes']): RouteSuggestion[] {
  const seen = new Set<string>()
  const out: RouteSuggestion[] = []
  for (const r of raw) {
    const routeId = r.routeId.trim()
    if (!getRoute(routeId) || seen.has(routeId)) continue
    seen.add(routeId)
    const confidence = Number.isFinite(r.confidence) ? Math.min(1, Math.max(0, r.confidence)) : 0
    out.push({ routeId, reason: r.reason.trim().slice(0, ROUTE_REASON_MAX), confidence })
  }
  return out.sort((a, b) => b.confidence - a.confidence).slice(0, 3)
}

/**
 * FR-13: guess nothing. Best confidence under 0.6, or (for the model) fewer
 * than two recognised facts => no routes, and the UI asks to repeat. The
 * keyword ranker has no facts: it only returns routes whose keywords literally
 * occur in the text, so only the confidence floor applies to it.
 */
function applyFr13(routes: RouteSuggestion[], facts: number | null): RouteSuggestion[] {
  const top = routes[0]?.confidence ?? 0
  if (top < 0.6 || (facts !== null && facts < 2)) return []
  return routes
}

/** The legacy form view: each route's form, first occurrence wins. */
function formSuggestions(routes: RouteSuggestion[]): Suggestion[] {
  const out: Suggestion[] = []
  for (const r of routes) {
    const route = getRoute(r.routeId)
    if (!route) continue
    const formId = formForRoute(route)
    if (!out.some((s) => s.formId === formId)) out.push({ formId, reason: r.reason, confidence: r.confidence })
  }
  return out
}

function toResponse(
  routes: RouteSuggestion[],
  understood: string,
  source: SuggestSource,
  requestId: string,
  text: string,
): SuggestResponse {
  return SuggestResponseSchema.parse({
    requestId,
    routes,
    suggestions: formSuggestions(routes),
    source,
    understood: understood.trim() || text,
  })
}

function fromPayload(payload: SuggestPayload): RouteSuggestion[] {
  return applyFr13(sanitiseRoutes(payload.routes), payload.facts?.length ?? 0)
}

function fromKeywords(text: string, uiLang: UiLang): RouteSuggestion[] {
  return applyFr13(suggestRoutesLocally(text, uiLang), null)
}

async function completeValidated(system: string, user: string): Promise<SuggestPayload | null> {
  const params = {
    system,
    user,
    schemaName: 'munshi_suggest',
    jsonSchema: z.toJSONSchema(SuggestPayloadSchema),
    maxOutputTokens: SUGGEST_MAX_TOKENS,
  }
  // ER-12: one automatic retry when the output does not satisfy the schema.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const raw = await completeJson(params)
    const parsed = SuggestPayloadSchema.safeParse(raw)
    if (parsed.success) return parsed.data
  }
  return null
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return jsonError('bad_request', 400)
  }
  const parsed = SuggestRequestSchema.safeParse(body)
  if (!parsed.success) return jsonError('bad_request', 400)
  const { text, uiLang, demo } = parsed.data

  const limit = rateLimit(clientIp(request))
  if (!limit.ok) return jsonError('rate_limited', 429, { retryAfter: limit.retryAfter })

  const requestId = makeRequestId()

  if (demo === true) {
    const validated = SuggestPayloadSchema.safeParse(findFixture('suggest', text))
    if (validated.success) {
      return Response.json(toResponse(fromPayload(validated.data), validated.data.understood, 'demo', requestId, text))
    }
    // Not a recorded sample: the free keyword ranker, never a provider call.
    return Response.json(toResponse(fromKeywords(text, uiLang), '', 'keywords', requestId, text))
  }

  let payload: SuggestPayload | null = null
  try {
    payload = await completeValidated(suggestSystem(uiLang), text)
  } catch {
    // No key, timeout, quota or bad JSON: fall through to the keyword ranker.
    payload = null
  }
  if (payload !== null) {
    return Response.json(toResponse(fromPayload(payload), payload.understood, 'llm', requestId, text))
  }
  return Response.json(toResponse(fromKeywords(text, uiLang), '', 'keywords', requestId, text))
}
