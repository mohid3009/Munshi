// Composer voice input: pure logic with fakes, the recorder with a mocked
// AudioContext, and the proxy client with a mocked fetch. No network, no mic.
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  BAR_COUNT,
  MAX_RECORD_MS,
  SILENCE_MS,
  SilenceDetector,
  appendTranscript,
  chooseEngine,
  errorKind,
  formatElapsed,
  idleBar,
  languagesFor,
  mapMediaError,
  needsConsent,
  normaliseLevel,
  smoothLevel,
  stopReason,
} from '../lib/voice/voiceLogic'
import { FlowApiRecorder, transcribeViaFlowApi } from '../lib/voice/flowApi'
import { FLOW_DICTIONARY_WORDS } from '../lib/voice/dictionary'
import { POST as sttPost } from '../app/api/stt/route'
import { __resetRateLimitForTests } from '../lib/http/rateLimit'

describe('engine selection', () => {
  it('prefers Flow when the key is configured, even if the browser has speech', () => {
    expect(chooseEngine(true, true)).toBe('flow')
    expect(chooseEngine(true, false)).toBe('flow')
  })
  it('falls back to browser speech, then to none', () => {
    expect(chooseEngine(false, true)).toBe('browser')
    expect(chooseEngine(false, false)).toBe('none')
  })
})

describe('consent gating', () => {
  it('asks only for Flow, only until the user agreed', () => {
    expect(needsConsent('flow', false)).toBe(true)
    expect(needsConsent('flow', true)).toBe(false)
    expect(needsConsent('browser', false)).toBe(false)
    expect(needsConsent('none', false)).toBe(false)
  })
})

describe('level shaping', () => {
  it('normalises RMS into 0..1 and ignores junk', () => {
    expect(normaliseLevel(0)).toBe(0)
    expect(normaliseLevel(Number.NaN)).toBe(0)
    expect(normaliseLevel(-1)).toBe(0)
    expect(normaliseLevel(1)).toBe(1)
    expect(normaliseLevel(0.1)).toBeGreaterThan(normaliseLevel(0.01))
    expect(normaliseLevel(0.003)).toBeLessThan(0.18) // room noise stays below the speech threshold
  })
  it('rises fast and falls slowly', () => {
    const up = smoothLevel(0, 1)
    const down = smoothLevel(1, 0)
    expect(up).toBeGreaterThan(0.5)
    expect(1 - down).toBeLessThan(up)
    expect(smoothLevel(0.4, 0.4)).toBeCloseTo(0.4)
  })
  it('idle breathing stays small and positive', () => {
    for (let i = 0; i < BAR_COUNT; i += 1) {
      const v = idleBar(i, 12345)
      expect(v).toBeGreaterThan(0.05)
      expect(v).toBeLessThan(0.25)
    }
  })
})

describe('stop conditions', () => {
  it('does not stop on silence before anyone has spoken', () => {
    const d = new SilenceDetector()
    expect(d.update(0.02, 0)).toBe(false)
    expect(d.update(0.02, SILENCE_MS * 3)).toBe(false)
  })
  it('stops after 2.5 s of quiet that follows speech, and speech resets the clock', () => {
    const d = new SilenceDetector()
    expect(d.update(0.5, 0)).toBe(false)
    expect(d.update(0.02, 1000)).toBe(false)
    expect(d.update(0.5, 2000)).toBe(false) // speech again
    expect(d.update(0.02, 3000)).toBe(false)
    expect(d.update(0.02, 3000 + SILENCE_MS - 1)).toBe(false)
    expect(d.update(0.02, 3000 + SILENCE_MS)).toBe(true)
  })
  it('caps a recording at 60 s and reports why', () => {
    expect(stopReason(MAX_RECORD_MS - 1, false)).toBeNull()
    expect(stopReason(MAX_RECORD_MS, false)).toBe('cap')
    expect(stopReason(1000, true)).toBe('silence')
  })
  it('formats the timer as m:ss', () => {
    expect(formatElapsed(0)).toBe('0:00')
    expect(formatElapsed(7400)).toBe('0:07')
    expect(formatElapsed(61000)).toBe('1:01')
  })
})

describe('appendTranscript', () => {
  it('appends with a single space and keeps typed text intact', () => {
    expect(appendTranscript('current illa', 'moonu naala')).toBe('current illa moonu naala')
  })
  it('does not double the space and does not start with one', () => {
    expect(appendTranscript('hello ', ' world ')).toBe('hello world')
    expect(appendTranscript('', 'world')).toBe('world')
    expect(appendTranscript('line one\n', 'two')).toBe('line one\ntwo')
  })
  it('ignores an empty transcript and respects the 4000 limit', () => {
    expect(appendTranscript('keep', '   ')).toBe('keep')
    expect(appendTranscript('a'.repeat(3999), 'bcd')).toHaveLength(4000)
  })
})

describe('languages and error kinds', () => {
  it('sends the UI language plus English for hi and ta', () => {
    expect(languagesFor('en')).toEqual(['en'])
    expect(languagesFor('ta')).toEqual(['ta', 'en'])
  })
  it('maps media errors', () => {
    expect(mapMediaError({ name: 'NotAllowedError' })).toEqual({ code: 'denied' })
    expect(mapMediaError({ name: 'NotFoundError' })).toEqual({ code: 'nomic' })
    expect(mapMediaError(new Error('x')).code).toBe('unsupported')
  })
  it('maps proxy and engine errors to message kinds; offline wins', () => {
    expect(errorKind({ code: 'denied' })).toBe('denied')
    expect(errorKind({ code: 'api', message: 'too_large' })).toBe('tooLarge')
    expect(errorKind({ code: 'api', message: 'key_not_set' })).toBe('keyNotSet')
    expect(errorKind({ code: 'api', message: 'upstream' })).toBe('upstream')
    expect(errorKind({ code: 'api', message: 'rate_limited' })).toBe('rateLimited')
    expect(errorKind({ code: 'timeout' })).toBe('timeout')
    expect(errorKind({ code: 'network' }, false)).toBe('offline')
  })
})

describe('dictionary', () => {
  it('stays within the 100-word cap and has no duplicates', () => {
    const lower = FLOW_DICTIONARY_WORDS.map((w) => w.toLowerCase())
    expect(FLOW_DICTIONARY_WORDS.length).toBeLessThanOrEqual(100)
    expect(new Set(lower).size).toBe(lower.length)
    expect(FLOW_DICTIONARY_WORDS).toContain('TANGEDCO')
  })
})

describe('FlowApiRecorder with a fake AudioContext', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  function stubAudio(getUserMedia: () => Promise<unknown>) {
    const stopTrack = vi.fn()
    const analyser = {
      fftSize: 0,
      getFloatTimeDomainData: (buf: Float32Array) => buf.fill(0.1),
    }
    const node = { connect: vi.fn(), disconnect: vi.fn() }
    class FakeContext {
      destination = {}
      constructor(public options: { sampleRate: number }) {}
      createMediaStreamSource = () => node
      createScriptProcessor = () => ({ ...node, onaudioprocess: null })
      createGain = () => ({ ...node, gain: { value: 1 } })
      createAnalyser = () => analyser
      close = async () => {}
    }
    vi.stubGlobal('window', { AudioContext: FakeContext })
    vi.stubGlobal('navigator', {
      mediaDevices: {
        getUserMedia: async () => {
          await getUserMedia()
          return { getTracks: () => [{ stop: stopTrack }] }
        },
      },
    })
    return { stopTrack }
  }

  it('reports a live level from the analyser and releases the microphone on stop', async () => {
    const { stopTrack } = stubAudio(async () => {})
    const recorder = new FlowApiRecorder()
    expect(recorder.getLevel()).toBe(0) // not recording yet
    await recorder.start()
    expect(recorder.getLevel()).toBeCloseTo(normaliseLevel(0.1), 5)
    const wav = await recorder.stop()
    expect(atob(wav).startsWith('RIFF')).toBe(true)
    expect(stopTrack).toHaveBeenCalled()
    expect(recorder.getLevel()).toBe(0)
  })

  it('turns a permission failure into a typed error', async () => {
    stubAudio(async () => {
      throw Object.assign(new Error('no'), { name: 'NotAllowedError' })
    })
    await expect(new FlowApiRecorder().start()).rejects.toEqual({ code: 'denied' })
  })
})

describe('transcribeViaFlowApi (mock fetch)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('posts language and dictionary and returns text with the detected language', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ text: 'current illa moonu naala', detectedLanguage: 'ta' }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const result = await transcribeViaFlowApi({ audioBase64: 'UklGRg==', languages: ['ta', 'en'], dictionaryContext: ['TANGEDCO'] })
    expect(result).toEqual({ text: 'current illa moonu naala', detectedLanguage: 'ta' })
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/stt')
    expect(JSON.parse(init.body as string)).toMatchObject({ language: ['ta', 'en'], dictionaryContext: ['TANGEDCO'] })
  })

  it('surfaces the server error code and network failures as typed errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'too_large' }), { status: 413 })))
    await expect(transcribeViaFlowApi({ audioBase64: 'x', languages: ['en'], dictionaryContext: [] })).rejects.toEqual({ code: 'api', message: 'too_large' })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
    await expect(transcribeViaFlowApi({ audioBase64: 'x', languages: ['en'], dictionaryContext: [] })).rejects.toEqual({ code: 'network' })
  })
})

describe('POST /api/stt additions', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    __resetRateLimitForTests()
  })

  const request = () =>
    new Request('http://localhost/api/stt', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '9.9.9.9' },
      body: JSON.stringify({ audio: 'UklGRg==', dictionaryContext: Array.from({ length: 60 }, (_, i) => `w${i}`) }),
    })

  it('passes up to 100 dictionary words, not 10', async () => {
    vi.stubEnv('WISPR_API_KEY', 'test-key')
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ text: 'ok' }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    await sttPost(request())
    const sent = JSON.parse((fetchMock.mock.calls[0] as [string, RequestInit])[1].body as string) as { context: { dictionary_context: string[] } }
    expect(sent.context.dictionary_context).toHaveLength(60)
  })

  it('rate limits per IP with 429', async () => {
    vi.stubEnv('WISPR_API_KEY', 'test-key')
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => new Response(JSON.stringify({ text: 'ok' }), { status: 200 })))
    let last = 200
    for (let i = 0; i < 25; i += 1) last = (await sttPost(request())).status
    expect(last).toBe(429)
  })
})
