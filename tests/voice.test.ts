// Voice layer unit tests: WAV encoding, dictionary building, /api/stt route.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bufferToBase64, encodeWav, FLOW_SAMPLE_RATE } from '../lib/voice/wav'
import { buildDictionaryWords } from '../lib/voice/flowApp'
import { localeFor } from '../lib/voice/webSpeech'
import { POST as sttPost } from '../app/api/stt/route'

describe('encodeWav (16 kHz mono 16-bit PCM)', () => {
  it('writes a correct RIFF/WAVE header', () => {
    const samples = new Float32Array([0, 0.5, -0.5, 1])
    const buffer = encodeWav(samples, FLOW_SAMPLE_RATE)
    const bytes = new Uint8Array(buffer)
    const view = new DataView(buffer)

    expect(String.fromCharCode(...bytes.subarray(0, 4))).toBe('RIFF')
    expect(String.fromCharCode(...bytes.subarray(8, 12))).toBe('WAVE')
    expect(String.fromCharCode(...bytes.subarray(36, 40))).toBe('data')
    expect(view.getUint32(24, true)).toBe(16000) // sample rate
    expect(view.getUint32(28, true)).toBe(32000) // byte rate = 16000 * 2
    expect(view.getUint16(34, true)).toBe(16) // bits per sample
    expect(view.getUint32(40, true)).toBe(8) // 4 samples * 2 bytes
    expect(buffer.byteLength).toBe(44 + 8)
  })

  it('clamps samples outside [-1, 1]', () => {
    const buffer = encodeWav(new Float32Array([2, -2]), FLOW_SAMPLE_RATE)
    const view = new DataView(buffer)
    expect(view.getInt16(44, true)).toBe(32767)
    expect(view.getInt16(46, true)).toBe(-32768)
  })

  it('base64 round-trips a small buffer', () => {
    const base64 = bufferToBase64(encodeWav(new Float32Array([0.25]), FLOW_SAMPLE_RATE))
    expect(base64.length).toBeGreaterThan(0)
    expect(() => atob(base64)).not.toThrow()
  })
})

describe('buildDictionaryWords (FR-5)', () => {
  it('dedupes case-insensitively and trims', () => {
    expect(buildDictionaryWords(['Ram Dei', ' ram dei ', 'श्याम लाल'], ['श्याम लाल', ''])).toEqual([
      'Ram Dei',
      'श्याम लाल',
    ])
  })

  it('caps the list at 100 entries (Flow dictionary limit)', () => {
    const many = Array.from({ length: 150 }, (_, i) => `word-${i}`)
    expect(buildDictionaryWords(many)).toHaveLength(100)
  })
})

describe('localeFor', () => {
  it('maps UI languages to recognition locales', () => {
    expect(localeFor('hi')).toBe('hi-IN')
    expect(localeFor('en')).toBe('en-IN')
    expect(localeFor('ur')).toBe('ur-IN')
    expect(localeFor('ta')).toBe('ta-IN')
  })
})

function makeSttRequest(body: unknown): Request {
  return new Request('http://localhost/api/stt', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('POST /api/stt (key-gated Flow proxy)', () => {
  beforeEach(() => {
    vi.unstubAllEnvs()
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('answers 503 key_not_set without a key (ADR-005)', async () => {
    vi.stubEnv('WISPR_API_KEY', '')
    const response = await sttPost(makeSttRequest({ audio: 'UklGRg==' }))
    expect(response.status).toBe(503)
    const body = (await response.json()) as { error: string }
    expect(body.error).toBe('key_not_set')
  })

  it('forwards to Flow with the bearer key and returns the text', async () => {
    vi.stubEnv('WISPR_API_KEY', 'test-key')
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ text: 'पेंशन बंद है', detected_language: 'hi' }), { status: 200 }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const response = await sttPost(
      makeSttRequest({ audio: 'UklGRg==', language: ['hi'], dictionaryContext: ['पेंशन'] }),
    )
    expect(response.status).toBe(200)
    const body = (await response.json()) as { text: string; detectedLanguage?: string }
    expect(body.text).toBe('पेंशन बंद है')
    expect(body.detectedLanguage).toBe('hi')

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('platform-api.wisprflow.ai')
    const headers = init.headers as Record<string, string>
    expect(headers.authorization).toBe('Bearer test-key')
    const sent = JSON.parse(init.body as string) as {
      language: string[]
      context: { dictionary_context: string[] }
    }
    expect(sent.language).toEqual(['hi'])
    expect(sent.context.dictionary_context).toEqual(['पेंशन'])
  })

  it('maps an upstream failure to a typed 502 without echoing the body', async () => {
    vi.stubEnv('WISPR_API_KEY', 'test-key')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('denied', { status: 401 })))
    const response = await sttPost(makeSttRequest({ audio: 'UklGRg==' }))
    expect(response.status).toBe(502)
    const body = (await response.json()) as { error: string }
    expect(body.error).toBe('upstream')
  })

  it('rejects an oversized payload with 413', async () => {
    vi.stubEnv('WISPR_API_KEY', 'test-key')
    const response = await sttPost(makeSttRequest({ audio: 'a'.repeat(27 * 1024 * 1024) }))
    expect(response.status).toBe(413)
  })

  it('answers 400 when the audio field is missing', async () => {
    vi.stubEnv('WISPR_API_KEY', 'test-key')
    const response = await sttPost(makeSttRequest({ language: ['hi'] }))
    expect(response.status).toBe(400)
  })
})
