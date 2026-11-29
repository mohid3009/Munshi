// Shared HTTP helpers for the AI routes (ER-11, ER-12 typed errors).
import { LlmError } from '../ai/providers/types'

export function jsonError(error: string, status: number, extra?: Record<string, unknown>): Response {
  return Response.json({ error, ...extra }, { status })
}

/** Map a provider failure to the PRD's typed error surface. Never echoes bodies. */
export function llmErrorResponse(error: unknown): Response {
  if (error instanceof LlmError) {
    switch (error.code) {
      case 'key_not_set':
        return jsonError('key_not_set', 503)
      case 'timeout':
        return jsonError('timeout', 504)
      case 'invalid_json':
        return jsonError('invalid_output', 502)
      default:
        return jsonError('upstream', 502)
    }
  }
  return jsonError('upstream', 500)
}
