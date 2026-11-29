// One interface for every free LLM provider (ADR-002).
// Pure TypeScript: no React, no Node APIs, no SDK dependencies.

export type LlmErrorCode = 'key_not_set' | 'upstream' | 'timeout' | 'invalid_json'

/** A typed provider failure. Routes map this to ER-11 / ER-12 responses. */
export class LlmError extends Error {
  readonly code: LlmErrorCode

  constructor(code: LlmErrorCode, message?: string) {
    super(message ?? code)
    this.name = 'LlmError'
    this.code = code
  }
}

export interface CompleteJsonParams {
  /** Stable system prompt (form catalogue / field rules). */
  system: string
  /** The villager's story or the filled facts. */
  user: string
  /** Stable name for the requested output, e.g. "munshi_fill". */
  schemaName: string
  /** Optional JSON Schema for providers that support structured output. */
  jsonSchema?: unknown
  maxOutputTokens: number
}

export interface LlmProvider {
  readonly name: string
  /** Ask the model for one JSON document. Retries invalid JSON once. */
  completeJson(params: CompleteJsonParams): Promise<unknown>
}

/** ADR-002 / PRD ER-11: 8 second ceiling for a single upstream call. */
export const TIMEOUT_MS = 8000
