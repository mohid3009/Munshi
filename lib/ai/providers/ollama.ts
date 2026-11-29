// Optional local Ollama provider (ADR-002, no key, fully offline).
// REST only: POST {OLLAMA_URL}/api/chat with format "json", stream false.
import { LlmError, type CompleteJsonParams, type LlmProvider } from './types'
import { parseJsonContent, postJson, readJson, retryInvalidJson } from './http'

function baseUrl(): string | undefined {
  const url = process.env.OLLAMA_URL?.trim()
  return url === '' ? undefined : url
}

function model(): string {
  return process.env.OLLAMA_MODEL?.trim() || 'gemma3:4b'
}

function messageContent(data: Record<string, unknown>): string {
  const message = data.message as { content?: string } | undefined
  return message?.content ?? ''
}

export const ollamaProvider: LlmProvider = {
  name: 'ollama',

  async completeJson(params: CompleteJsonParams): Promise<unknown> {
    const base = baseUrl()
    if (!base) throw new LlmError('key_not_set')

    const call = async (): Promise<unknown> => {
      const response = await postJson(`${base.replace(/\/+$/, '')}/api/chat`, {
        model: model(),
        messages: [
          { role: 'system', content: params.system },
          { role: 'user', content: params.user },
        ],
        format: 'json',
        stream: false,
        options: { temperature: 0, num_predict: params.maxOutputTokens },
      })
      const data = await readJson(response)
      const text = messageContent(data)
      if (text.trim() === '') throw new LlmError('invalid_json')
      return parseJsonContent(text)
    }

    return retryInvalidJson(call)
  },
}
