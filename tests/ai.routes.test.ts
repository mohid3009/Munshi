// Route tests for /api/suggest and /api/fill (ER-11/ER-12, FR-13, FR-17..FR-22).
// The provider module is mocked; no network, no keys needed.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { __resetRateLimitForTests } from '../lib/http/rateLimit'

vi.mock('../lib/ai/providers', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/ai/providers')>()
  return { ...actual, completeJson: vi.fn() }
})

import { completeJson } from '../lib/ai/providers'
import { POST as suggestPost } from '../app/api/suggest/route'
import { POST as fillPost } from '../app/api/fill/route'

const completeJsonMock = vi.mocked(completeJson)

let ipCounter = 0
function makeRequest(path: string, body: unknown): Request {
  ipCounter += 1
  return new Request(`http://localhost${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': `test-${ipCounter}`,
    },
    body: JSON.stringify(body),
  })
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  return (await response.json()) as Record<string, unknown>
}

const STORY =
  'Pension chaar mahine se band hai, nahi nahi, paanch mahine, naam Ram Devi, pati Shyam Lal, gaon Sarai.'

beforeEach(() => {
  completeJsonMock.mockReset()
  __resetRateLimitForTests()
})

describe('POST /api/suggest', () => {
  it('returns the top 3 with reasons and confidence (FR-12)', async () => {
    completeJsonMock.mockResolvedValueOnce({
      suggestions: [
        { formId: 'jansunwai_complaint', reason: 'पेंशन रुकने की शिकायत', confidence: 0.86 },
        { formId: 'electricity_bill_revision', reason: 'बिजली', confidence: 0.03 },
        { formId: 'ration_card_correction', reason: 'राशन', confidence: 0.4 },
      ],
      understood: 'पेंशन बंद',
      facts: ['राम देई', 'पाँच महीने'],
    })
    const response = await suggestPost(makeRequest('/api/suggest', { text: STORY, uiLang: 'hi' }))
    expect(response.status).toBe(200)
    const body = await readJson(response)
    const suggestions = body.suggestions as Array<{ formId: string; confidence: number }>
    expect(suggestions).toHaveLength(3)
    expect(suggestions[0]?.formId).toBe('jansunwai_complaint')
    expect(suggestions[0]?.confidence).toBe(0.86)
    expect(typeof body.understood).toBe('string')
    expect((body.understood as string).length).toBeGreaterThan(0)
    expect(typeof body.requestId).toBe('string')
  })

  it('returns no suggestions below the 0.6 confidence floor (FR-13)', async () => {
    completeJsonMock.mockResolvedValueOnce({
      suggestions: [{ formId: 'jansunwai_complaint', reason: 'r', confidence: 0.5 }],
      understood: 'कुछ सुना',
      facts: ['a', 'b'],
    })
    const response = await suggestPost(makeRequest('/api/suggest', { text: 'kuch aur', uiLang: 'hi' }))
    expect(response.status).toBe(200)
    const body = await readJson(response)
    expect(body.suggestions).toEqual([])
  })

  it('returns no suggestions with fewer than two facts (FR-13)', async () => {
    completeJsonMock.mockResolvedValueOnce({
      suggestions: [{ formId: 'jansunwai_complaint', reason: 'r', confidence: 0.9 }],
      understood: 'x',
      facts: ['सिर्फ एक'],
    })
    const response = await suggestPost(makeRequest('/api/suggest', { text: 'ek hi baat', uiLang: 'hi' }))
    const body = await readJson(response)
    expect(body.suggestions).toEqual([])
  })

  it('retries an invalid payload once, then answers 502 (ER-12)', async () => {
    completeJsonMock.mockResolvedValue({ nonsense: true })
    const response = await suggestPost(makeRequest('/api/suggest', { text: STORY, uiLang: 'hi' }))
    expect(response.status).toBe(502)
    expect((await readJson(response)).error).toBe('invalid_output')
    expect(completeJsonMock).toHaveBeenCalledTimes(2)
  })

  it('surfaces key_not_set as 503 (ADR-005)', async () => {
    completeJsonMock.mockRejectedValueOnce(new (await import('../lib/ai/providers')).LlmError('key_not_set'))
    const response = await suggestPost(makeRequest('/api/suggest', { text: STORY, uiLang: 'hi' }))
    expect(response.status).toBe(503)
    expect((await readJson(response)).error).toBe('key_not_set')
  })

  it('rejects input over 4,000 characters (PRD 13)', async () => {
    const response = await suggestPost(
      makeRequest('/api/suggest', { text: 'a'.repeat(4001), uiLang: 'hi' }),
    )
    expect(response.status).toBe(400)
  })

  it('demo mode replays the fixture without calling the provider', async () => {
    const response = await suggestPost(
      makeRequest('/api/suggest', { text: STORY, uiLang: 'hi', demo: true }),
    )
    expect(response.status).toBe(200)
    const body = await readJson(response)
    const suggestions = body.suggestions as Array<{ formId: string }>
    expect(suggestions[0]?.formId).toBe('jansunwai_complaint')
    expect(completeJsonMock).not.toHaveBeenCalled()
  })

  it('rate limits per IP after 20 requests a minute (PRD 13)', async () => {
    const ip = 'flood-1'
    let last: Response | null = null
    for (let i = 0; i < 21; i += 1) {
      last = await suggestPost(
        new Request('http://localhost/api/suggest', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
          body: JSON.stringify({ text: STORY, uiLang: 'hi', demo: true }),
        }),
      )
      if (last.status === 429) break
    }
    expect(last?.status).toBe(429)
  })
})

describe('POST /api/fill', () => {
  const FORM = 'jansunwai_complaint'

  it('fills fields, runs the heard check, and asks for the next missing field', async () => {
    completeJsonMock.mockResolvedValueOnce({
      values: {
        applicant_name: { value: 'राम देवी', status: 'ok', heard: 'Ram Devi' },
        relation_name: { value: 'श्याम लाल', status: 'ok', heard: 'Shyam Lal' },
        village: { value: 'सराय', status: 'ok', heard: 'gaon Sarai' },
        description: {
          value: 'आवेदिका राम देवी की वृद्धावस्था पेंशन पाँच माह से बंद है।',
          status: 'ok',
        },
      },
    })
    const response = await fillPost(
      makeRequest('/api/fill', { text: STORY, formId: FORM, values: {}, uiLang: 'hi' }),
    )
    expect(response.status).toBe(200)
    const body = await readJson(response)
    const values = body.values as Record<string, { value: string; status: string }>
    expect(values.applicant_name?.value).toBe('राम देवी')
    expect(values.applicant_name?.status).toBe('ok')
    expect(body.nextAsk).toBe('mobile') // first required field still missing, in form order
    const say = body.say as string
    expect(say).toContain('मोबाइल') // asks for the mobile in the UI language
  })

  it('marks an invented fact unsure (FR-17: heard must occur in the input)', async () => {
    completeJsonMock.mockResolvedValueOnce({
      values: { applicant_name: { value: 'राम असली', status: 'ok', heard: 'Ram Asli' } },
    })
    const response = await fillPost(
      makeRequest('/api/fill', { text: STORY, formId: FORM, values: {}, uiLang: 'hi' }),
    )
    const body = await readJson(response)
    const values = body.values as Record<string, { status: string }>
    expect(values.applicant_name?.status).toBe('unsure')
  })

  it('flags a wrong number length with got and want (ER-5)', async () => {
    completeJsonMock.mockResolvedValueOnce({
      values: {
        mobile: { value: 'nau aath saat', status: 'ok', heard: 'nau aath saat' },
      },
    })
    const response = await fillPost(
      makeRequest('/api/fill', {
        text: 'mobile nau aath saat',
        formId: FORM,
        values: {},
        uiLang: 'hi',
      }),
    )
    const body = await readJson(response)
    const values = body.values as Record<string, { value: string; status: string }>
    expect(values.mobile?.value).toBe('987')
    expect(values.mobile?.status).toBe('unsure')
    expect(body.warnings).toBeDefined()
    const say = body.say as string
    expect(say).toContain('3') // got 3 digits
    expect(say).toContain('10') // want 10
  })

  it('merges a replacement: newest wins, previous kept, unsure until confirmed (FR-19)', async () => {
    completeJsonMock.mockResolvedValueOnce({
      values: { applicant_name: { value: 'राम देई', status: 'ok', heard: 'Ram Dei' } },
    })
    const response = await fillPost(
      makeRequest('/api/fill', {
        text: 'naam Ram Dei hai, Devi nahi',
        formId: FORM,
        values: { applicant_name: { value: 'राम देवी', status: 'ok', heard: 'Ram Devi' } },
        uiLang: 'hi',
      }),
    )
    const body = await readJson(response)
    const values = body.values as Record<
      string,
      { value: string; status: string; previous?: string }
    >
    expect(values.applicant_name?.value).toBe('राम देई')
    expect(values.applicant_name?.status).toBe('unsure')
    expect(values.applicant_name?.previous).toBe('राम देवी')
  })

  it('regenerates a description with an invented number once, then warns (FR-26)', async () => {
    const badPayload = {
      values: {
        description: {
          value: 'आवेदिका राम देई की पेंशन १२ माह से बंद है।',
          status: 'ok',
        },
      },
    }
    completeJsonMock.mockResolvedValue(badPayload)
    const response = await fillPost(
      makeRequest('/api/fill', { text: STORY, formId: FORM, values: {}, uiLang: 'hi' }),
    )
    const body = await readJson(response)
    const values = body.values as Record<string, { status: string }>
    expect(values.description?.status).toBe('unsure')
    expect(body.warnings).toBeDefined()
    expect(completeJsonMock).toHaveBeenCalledTimes(2) // one regeneration, no more
  })

  it('says what it heard when nothing usable was extracted (ER-6)', async () => {
    completeJsonMock.mockResolvedValueOnce({ values: {} })
    const response = await fillPost(
      makeRequest('/api/fill', { text: 'बहुत शोर है', formId: FORM, values: {}, uiLang: 'hi' }),
    )
    const body = await readJson(response)
    expect(body.nextAsk).toBe('applicant_name')
    const say = body.say as string
    expect(say.length).toBeGreaterThan(0)
  })

  it('demo mode replays the fixture and never calls the provider', async () => {
    const response = await fillPost(
      makeRequest('/api/fill', { text: STORY, formId: FORM, values: {}, uiLang: 'hi', demo: true }),
    )
    expect(response.status).toBe(200)
    const body = await readJson(response)
    const values = body.values as Record<string, { value: string }>
    expect(values.applicant_name?.value).toBe('राम देवी')
    expect(completeJsonMock).not.toHaveBeenCalled()
  })

  it('rejects an unknown form id', async () => {
    const response = await fillPost(
      makeRequest('/api/fill', { text: STORY, formId: 'nope', values: {}, uiLang: 'hi' }),
    )
    expect(response.status).toBe(400)
    expect((await readJson(response)).error).toBe('unknown_form')
  })
})
