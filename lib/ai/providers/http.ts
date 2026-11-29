// Shared fetch plumbing for the three providers.
// Request and response bodies are never logged (PRD 13 privacy).
import { LlmError, TIMEOUT_MS } from './types'

/** POST JSON with an 8 s AbortController timeout. */
export async function postJson(
  url: string,
  body: unknown,
  headers: Record<string, string> = {},
): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    return await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
      cache: 'no-store',
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new LlmError('timeout')
    }
    throw new LlmError('upstream')
  } finally {
    clearTimeout(timer)
  }
}

/** Read a JSON response body, mapping transport problems to typed errors. */
export async function readJson(response: Response): Promise<Record<string, unknown>> {
  if (!response.ok) throw new LlmError('upstream')
  try {
    const data: unknown = await response.json()
    if (data === null || typeof data !== 'object') throw new Error('not an object')
    return data as Record<string, unknown>
  } catch {
    throw new LlmError('upstream')
  }
}

/**
 * Models occasionally wrap JSON in a markdown fence or add a short prefix.
 * Keep the parser strict: only fences and surrounding whitespace are removed.
 */
export function parseJsonContent(text: string): unknown {
  const trimmed = text.trim()
  const fenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()
  try {
    return JSON.parse(fenced)
  } catch {
    throw new LlmError('invalid_json')
  }
}

/**
 * ADR-002: retry invalid JSON once, then let the typed error surface (ER-12).
 * Other errors (timeout, upstream, missing key) are not retried here.
 */
export async function retryInvalidJson(call: () => Promise<unknown>): Promise<unknown> {
  try {
    return await call()
  } catch (error) {
    if (error instanceof LlmError && error.code === 'invalid_json') {
      return call()
    }
    throw error
  }
}
