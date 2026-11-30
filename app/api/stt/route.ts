// POST /api/stt — key-gated proxy to the Wispr Flow Voice API (ADR-001).
// The key lives only in the server env. Bodies and audio are never logged.
import { clientIp, rateLimit } from '../../../lib/http/rateLimit'

import { envKey } from '../../../lib/env'

const FLOW_ENDPOINT = 'https://platform-api.wisprflow.ai/api/v1/dash/api'
// A 60 s clip can take longer than the 8 s used for text calls; the browser gives up at 20 s.
const TIMEOUT_MS = 15000
// base64 inflates by 4/3; the Flow limit is 25 MB of WAV.
const MAX_AUDIO_BASE64 = 26 * 1024 * 1024

interface SttBody {
  audio?: unknown
  language?: unknown
  dictionaryContext?: unknown
  beforeText?: unknown
  afterText?: unknown
}

function stringList(value: unknown, fallback: string[], max = 10): string[] {
  if (!Array.isArray(value)) return fallback
  const list = value.filter((item): item is string => typeof item === 'string' && item !== '')
  return list.length > 0 ? list.slice(0, max) : fallback
}

export async function POST(request: Request): Promise<Response> {
  const key = envKey('WISPR_API_KEY')
  if (!key) {
    return Response.json({ error: 'key_not_set' }, { status: 503 })
  }

  let body: SttBody
  try {
    body = (await request.json()) as SttBody
  } catch {
    return Response.json({ error: 'bad_request' }, { status: 400 })
  }

  if (typeof body.audio !== 'string' || body.audio === '') {
    return Response.json({ error: 'bad_request' }, { status: 400 })
  }
  if (body.audio.length > MAX_AUDIO_BASE64) {
    return Response.json({ error: 'too_large' }, { status: 413 })
  }
  const limit = rateLimit(clientIp(request))
  if (!limit.ok) {
    return Response.json({ error: 'rate_limited', retryAfter: limit.retryAfter }, { status: 429 })
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(FLOW_ENDPOINT, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        audio: body.audio,
        language: stringList(body.language, ['hi', 'en']),
        context: {
          app: { type: 'other' },
          dictionary_context: stringList(body.dictionaryContext, [], 100), // Flow's own list cap is not documented; 100 matches buildDictionaryWords
          textbox_contents: {
            before_text: typeof body.beforeText === 'string' ? body.beforeText : '',
            selected_text: '',
            after_text: typeof body.afterText === 'string' ? body.afterText : '',
          },
        },
      }),
      signal: controller.signal,
      cache: 'no-store',
    })

    if (!response.ok) {
      return Response.json({ error: 'upstream' }, { status: 502 })
    }
    const data = (await response.json()) as { text?: string; detected_language?: string }
    return Response.json({ text: data.text ?? '', detectedLanguage: data.detected_language })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return Response.json({ error: 'timeout' }, { status: 504 })
    }
    return Response.json({ error: 'network' }, { status: 502 })
  } finally {
    clearTimeout(timer)
  }
}
