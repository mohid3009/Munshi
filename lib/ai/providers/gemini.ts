// Google Gemini free tier (ADR-002, default provider).
// REST only: POST /v1beta/models/{model}:generateContent.
import { LlmError, type CompleteJsonParams, type LlmProvider } from './types'
import { parseJsonContent, postJson, readJson, retryInvalidJson } from './http'

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models'

function apiKey(): string | undefined {
  const key = process.env.GEMINI_API_KEY?.trim()
  return key === '' ? undefined : key
}

function model(): string {
  return process.env.LLM_MODEL?.trim() || 'gemini-3.8-flash'
}

/**
 * Zod's JSON Schema is close to Gemini's OpenAPI subset but not identical:
 * drop `$schema`/`additionalProperties` and upper-case type names. If the API
 * still rejects the schema (400), the caller retries with mime-only JSON.
 */
function toGeminiSchema(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(toGeminiSchema)
  if (schema !== null && typeof schema === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(schema)) {
      if (key === '$schema' || key === '$id' || key === 'additionalProperties') continue
      out[key] = key === 'type' && typeof value === 'string' ? value.toUpperCase() : toGeminiSchema(value)
    }
    return out
  }
  return schema
}

function candidateText(data: Record<string, unknown>): string {
  const candidates = data.candidates
  if (!Array.isArray(candidates) || candidates.length === 0) return ''
  const first = candidates[0] as { content?: { parts?: Array<{ text?: string }> } }
  const parts = first.content?.parts
  if (!Array.isArray(parts)) return ''
  return parts.map((part) => part.text ?? '').join('')
}

type Attempt = { value: unknown } | { retryWithoutSchema: true }

export const geminiProvider: LlmProvider = {
  name: 'gemini',

  async completeJson(params: CompleteJsonParams): Promise<unknown> {
    const key = apiKey()
    if (!key) throw new LlmError('key_not_set')

    const url = `${BASE}/${encodeURIComponent(model())}:generateContent?key=${encodeURIComponent(key)}`

    const attempt = async (includeSchema: boolean): Promise<Attempt> => {
      const generationConfig: Record<string, unknown> = {
        temperature: 0,
        maxOutputTokens: params.maxOutputTokens,
        responseMimeType: 'application/json',
      }
      if (includeSchema && params.jsonSchema !== undefined) {
        generationConfig.responseSchema = toGeminiSchema(params.jsonSchema)
      }

      const response = await postJson(url, {
        systemInstruction: { parts: [{ text: params.system }] },
        contents: [{ role: 'user', parts: [{ text: params.user }] }],
        generationConfig,
      })

      // Structured output is a bonus: fall back to mime-only JSON on a 400.
      if (includeSchema && response.status === 400) return { retryWithoutSchema: true }

      const data = await readJson(response)
      const text = candidateText(data)
      if (text.trim() === '') throw new LlmError('invalid_json')
      return { value: parseJsonContent(text) }
    }

    return retryInvalidJson(async () => {
      const first = await attempt(true)
      if (!('retryWithoutSchema' in first)) return first.value
      const second = await attempt(false)
      if ('retryWithoutSchema' in second) throw new LlmError('upstream')
      return second.value
    })
  },
}
