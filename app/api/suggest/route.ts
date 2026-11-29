// POST /api/suggest (PRD 9.5, 9.7, FR-12, FR-13).
// Stateless: no request bodies are logged, nothing is stored.
import { z } from 'zod'
import { completeJson } from '../../../lib/ai/providers'
import { SUGGEST_MAX_TOKENS, suggestSystem } from '../../../lib/ai/prompts'
import {
  SuggestPayloadSchema,
  SuggestRequestSchema,
  SuggestResponseSchema,
  type SuggestPayload,
  type SuggestResponse,
} from '../../../lib/ai/schemas'
import { normaliseText } from '../../../lib/checks/heard'
import { jsonError, llmErrorResponse } from '../../../lib/http/api'
import { clientIp, rateLimit } from '../../../lib/http/rateLimit'
import fixture from '../../../fixtures/sample-ram-dei.json'

const FIXTURE = fixture as {
  entries: Array<{ kind: 'suggest' | 'fill'; match: string; response: unknown }>
}

function makeRequestId(): string {
  return `r_${crypto.randomUUID().slice(0, 8)}`
}

function findFixture(kind: 'suggest' | 'fill', text: string): unknown | undefined {
  const wanted = normaliseText(text)
  const entry = FIXTURE.entries.find(
    (candidate) => candidate.kind === kind && wanted.includes(normaliseText(candidate.match)),
  )
  return entry?.response
}

/**
 * FR-13: guess nothing. When the best confidence is under 0.6 or fewer than
 * two facts were recognised, return no suggestions — the UI asks to repeat.
 */
function applyFr13(payload: SuggestPayload): SuggestPayload {
  const top = payload.suggestions[0]?.confidence ?? 0
  const facts = payload.facts?.length ?? 0
  if (top < 0.6 || facts < 2) return { ...payload, suggestions: [] }
  return payload
}

function toResponse(payload: SuggestPayload, requestId: string, fallbackUnderstood: string): SuggestResponse {
  const applied = applyFr13(payload)
  const suggestions = [...applied.suggestions]
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 3)
  return SuggestResponseSchema.parse({
    requestId,
    suggestions,
    understood: applied.understood.trim() || fallbackUnderstood,
  })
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
    const response = findFixture('suggest', text)
    const validated = SuggestPayloadSchema.safeParse(response)
    if (!validated.success) return jsonError('no_fixture', 404)
    return Response.json(toResponse(validated.data, requestId, text))
  }

  try {
    const payload = await completeValidated(suggestSystem(uiLang), text)
    if (payload === null) return jsonError('invalid_output', 502)
    return Response.json(toResponse(payload, requestId, text))
  } catch (error) {
    return llmErrorResponse(error)
  }
}
