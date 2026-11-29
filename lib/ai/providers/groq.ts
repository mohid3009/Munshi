// Groq free tier, OpenAI-compatible chat completions (ADR-002, backup).
// REST only: POST /openai/v1/chat/completions.
import { LlmError, type CompleteJsonParams, type LlmProvider } from './types'
import { parseJsonContent, postJson, readJson, retryInvalidJson } from './http'

const URL = 'https://api.groq.com/openai/v1/chat/completions'

function apiKey(): string | undefined {
  const key = process.env.GROQ_API_KEY?.trim()
  return key === '' ? undefined : key
}

function model(): string {
  return process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b'
}

function messageContent(data: Record<string, unknown>): string {
  const choices = data.choices
  if (!Array.isArray(choices) || choices.length === 0) return ''
  const first = choices[0] as { message?: { content?: string } }
  return first.message?.content ?? ''
}

export const groqProvider: LlmProvider = {
  name: 'groq',

  async completeJson(params: CompleteJsonParams): Promise<unknown> {
    const key = apiKey()
    if (!key) throw new LlmError('key_not_set')

    const call = async (): Promise<unknown> => {
      const response = await postJson(
        URL,
        {
          model: model(),
          messages: [
            { role: 'system', content: params.system },
            { role: 'user', content: params.user },
          ],
          temperature: 0,
          max_tokens: params.maxOutputTokens,
          response_format: { type: 'json_object' },
          stream: false,
        },
        { authorization: `Bearer ${key}` },
      )
      const data = await readJson(response)
      const text = messageContent(data)
      if (text.trim() === '') throw new LlmError('invalid_json')
      return parseJsonContent(text)
    }

    return retryInvalidJson(call)
  },
}
