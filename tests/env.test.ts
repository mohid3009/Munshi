import { afterEach, describe, expect, it, vi } from 'vitest'
import { envKey } from '../lib/env'
import { isProviderConfigured } from '../lib/ai/providers'
import { GET as health } from '../app/api/health/route'
import { POST as stt } from '../app/api/stt/route'

afterEach(() => vi.unstubAllEnvs())

describe('envKey', () => {
  it('returns a real value, trimmed', () => {
    vi.stubEnv('GEMINI_API_KEY', '  AIzaSyExampleRealLookingKey123  ')
    expect(envKey('GEMINI_API_KEY')).toBe('AIzaSyExampleRealLookingKey123')
  })

  it('is undefined when missing, empty or whitespace', () => {
    vi.stubEnv('GEMINI_API_KEY', '')
    expect(envKey('GEMINI_API_KEY')).toBeUndefined()
    vi.stubEnv('GEMINI_API_KEY', '   ')
    expect(envKey('GEMINI_API_KEY')).toBeUndefined()
    expect(envKey('MUNSHI_TEST_NOT_DEFINED')).toBeUndefined()
  })

  it('treats the .env.example placeholders as not set', () => {
    for (const placeholder of ['your-gemini-key-here', 'your-groq-key-here', 'your-wispr-key-here', 'YOUR_KEY', '<paste key>', 'changeme', 'xxxxxxxx']) {
      vi.stubEnv('GEMINI_API_KEY', placeholder)
      expect(envKey('GEMINI_API_KEY'), placeholder).toBeUndefined()
    }
  })
})

describe('an untouched .env.example behaves like no keys', () => {
  it('reports every provider as not configured and /api/health as keyless', async () => {
    vi.stubEnv('LLM_PROVIDER', 'gemini')
    vi.stubEnv('GEMINI_API_KEY', 'your-gemini-key-here')
    vi.stubEnv('GROQ_API_KEY', 'your-groq-key-here')
    vi.stubEnv('WISPR_API_KEY', 'your-wispr-key-here')
    expect(isProviderConfigured('gemini')).toBe(false)
    expect(isProviderConfigured('groq')).toBe(false)
    const body = await (await health()).json()
    expect(body).toEqual({ llm: false, llmProvider: 'gemini', wisprApi: false })
  })

  it('reports a real key as configured', async () => {
    vi.stubEnv('LLM_PROVIDER', 'groq')
    vi.stubEnv('GROQ_API_KEY', 'gsk_realLookingKey0123456789')
    vi.stubEnv('WISPR_API_KEY', 'wispr_realLookingKey0123456789')
    const body = await (await health()).json()
    expect(body).toEqual({ llm: true, llmProvider: 'groq', wisprApi: true })
  })

  it('/api/stt answers key_not_set (503) for a placeholder key', async () => {
    vi.stubEnv('WISPR_API_KEY', 'your-wispr-key-here')
    const res = await stt(new Request('http://localhost/api/stt', { method: 'POST', body: JSON.stringify({ audio: 'AAAA' }) }))
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ error: 'key_not_set' })
  })
})
