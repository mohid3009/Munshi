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
import { SAMPLE_STORY_TN } from '../lib/ai/fixtures'
import { ROUTE_REASON_MAX } from '../lib/ai/schemas'
import { formForRoute, getRoute } from '../lib/complaints'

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

const TN_STORY = SAMPLE_STORY_TN

const STORY =
  'Pension chaar mahine se band hai, nahi nahi, paanch mahine, naam Ram Devi, pati Shyam Lal, gaon Sarai.'

beforeEach(() => {
  completeJsonMock.mockReset()
  __resetRateLimitForTests()
})

describe('POST /api/suggest (complaint routes)', () => {
  const llm = (routes: unknown[], facts = ['Kavitha', '3 naala']) => ({ routes, understood: 'மின்சாரம் இல்லை', facts })

  it('returns the top 3 catalogue routes, best first, plus the legacy form view (FR-12)', async () => {
    completeJsonMock.mockResolvedValueOnce(
      llm([
        { routeId: 'tn_cm_helpline', reason: 'CM helpline', confidence: 0.3 },
        { routeId: 'tn_electricity_minnagam', reason: 'Power cut', confidence: 0.86 },
        { routeId: 'general_grievance_letter', reason: 'Letter', confidence: 0.1 },
        { routeId: 'tn_ration_pds', reason: 'Ration', confidence: 0.05 },
      ]),
    )
    const response = await suggestPost(makeRequest('/api/suggest', { text: TN_STORY, uiLang: 'ta' }))
    expect(response.status).toBe(200)
    const body = await readJson(response)
    const routes = body.routes as Array<{ routeId: string; confidence: number }>
    expect(routes.map((r) => r.routeId)).toEqual(['tn_electricity_minnagam', 'tn_cm_helpline', 'general_grievance_letter'])
    expect(routes[0]?.confidence).toBe(0.86)
    expect(body.source).toBe('llm')
    expect(body.suggestions).toEqual([{ formId: 'fallback_letter', reason: 'Power cut', confidence: 0.86 }])
    expect(typeof body.requestId).toBe('string')
  })

  it('drops unknown or duplicate ids, clamps confidence, caps reasons (never invents a route)', async () => {
    completeJsonMock.mockResolvedValueOnce(
      llm([
        { routeId: 'tn_made_up_office', reason: 'x', confidence: 0.99 },
        { routeId: ' tn_electricity_minnagam ', reason: 'r'.repeat(500), confidence: 7 },
        { routeId: 'tn_electricity_minnagam', reason: 'again', confidence: 0.9 },
        { routeId: 'tn_cm_helpline', reason: 'cm', confidence: -2 },
      ]),
    )
    const body = await readJson(await suggestPost(makeRequest('/api/suggest', { text: TN_STORY, uiLang: 'en' })))
    const routes = body.routes as Array<{ routeId: string; reason: string; confidence: number }>
    expect(routes.map((r) => r.routeId)).toEqual(['tn_electricity_minnagam', 'tn_cm_helpline'])
    expect(routes[0]?.confidence).toBe(1)
    expect(routes[0]?.reason.length).toBe(ROUTE_REASON_MAX)
    expect(routes[1]?.confidence).toBe(0)
  })

  it('returns no routes below the 0.6 confidence floor (FR-13)', async () => {
    completeJsonMock.mockResolvedValueOnce(llm([{ routeId: 'tn_ration_pds', reason: 'r', confidence: 0.5 }], ['a', 'b']))
    const body = await readJson(await suggestPost(makeRequest('/api/suggest', { text: 'kuch aur', uiLang: 'hi' })))
    expect(body.routes).toEqual([])
    expect(body.suggestions).toEqual([])
  })

  it('returns no routes with fewer than two facts (FR-13)', async () => {
    completeJsonMock.mockResolvedValueOnce(llm([{ routeId: 'tn_ration_pds', reason: 'r', confidence: 0.9 }], ['one']))
    const body = await readJson(await suggestPost(makeRequest('/api/suggest', { text: 'ration', uiLang: 'en' })))
    expect(body.routes).toEqual([])
  })

  it('only an unknown id from the model gives no routes, never a guess', async () => {
    completeJsonMock.mockResolvedValueOnce(llm([{ routeId: 'tn_fake', reason: 'r', confidence: 0.95 }]))
    const body = await readJson(await suggestPost(makeRequest('/api/suggest', { text: TN_STORY, uiLang: 'en' })))
    expect(body.routes).toEqual([])
  })

  it('invalid output twice falls back to keywords (ER-12 retry kept)', async () => {
    completeJsonMock.mockResolvedValue({ nonsense: true })
    const response = await suggestPost(makeRequest('/api/suggest', { text: 'current illa 3 naala', uiLang: 'en' }))
    expect(response.status).toBe(200)
    const body = await readJson(response)
    expect(completeJsonMock).toHaveBeenCalledTimes(2)
    expect(body.source).toBe('keywords')
    expect((body.routes as Array<{ routeId: string }>)[0]?.routeId).toBe('tn_electricity_minnagam')
  })

  it('no AI key: free keyword ranking with a transparent reason (ADR-005)', async () => {
    completeJsonMock.mockRejectedValueOnce(new (await import('../lib/ai/providers')).LlmError('key_not_set'))
    const response = await suggestPost(makeRequest('/api/suggest', { text: 'ration card name thappu', uiLang: 'en' }))
    expect(response.status).toBe(200)
    const body = await readJson(response)
    expect(body.source).toBe('keywords')
    const routes = body.routes as Array<{ routeId: string; reason: string }>
    expect(routes[0]).toMatchObject({ routeId: 'tn_ration_pds', reason: 'Matched: ration, ration card' })
    expect(body.understood).toBe('ration card name thappu')
  })

  it('provider failure with nothing recognisable gives empty routes (ask to repeat)', async () => {
    completeJsonMock.mockRejectedValueOnce(new (await import('../lib/ai/providers')).LlmError('timeout'))
    const body = await readJson(await suggestPost(makeRequest('/api/suggest', { text: 'hmm hmm', uiLang: 'en' })))
    expect(body.routes).toEqual([])
  })

  it('rejects input over 4,000 characters (PRD 13)', async () => {
    const response = await suggestPost(
      makeRequest('/api/suggest', { text: 'a'.repeat(4001), uiLang: 'hi' }),
    )
    expect(response.status).toBe(400)
  })

  it('demo mode replays the Tamil Nadu sample without calling the provider', async () => {
    const response = await suggestPost(makeRequest('/api/suggest', { text: TN_STORY, uiLang: 'ta', demo: true }))
    expect(response.status).toBe(200)
    const body = await readJson(response)
    expect(body.source).toBe('demo')
    expect((body.routes as Array<{ routeId: string }>)[0]?.routeId).toBe('tn_electricity_minnagam')
    expect(completeJsonMock).not.toHaveBeenCalled()
  })

  it('demo mode still replays the older sample (migrated to routes)', async () => {
    const body = await readJson(await suggestPost(makeRequest('/api/suggest', { text: STORY, uiLang: 'hi', demo: true })))
    expect((body.routes as Array<{ routeId: string }>)[0]?.routeId).toBe('tn_social_security_pension')
    expect(completeJsonMock).not.toHaveBeenCalled()
  })

  it('demo mode falls back to the keyword ranker for a sentence with no recorded fixture', async () => {
    const response = await suggestPost(
      makeRequest('/api/suggest', { text: 'थोड़े दिन से मेरे गांव में पानी नहीं आ रहा है।', uiLang: 'hi', demo: true }),
    )
    expect(response.status).toBe(200)
    const body = await readJson(response)
    expect(body.source).toBe('keywords')
    const ids = (body.routes as Array<{ routeId: string }>).map((r) => r.routeId)
    expect(ids).toContain('chennai_metrowater_complaint')
    expect(ids).toContain('tn_cm_helpline')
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

  it('never logs the request body', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}))
    completeJsonMock.mockRejectedValueOnce(new Error('boom'))
    await suggestPost(makeRequest('/api/suggest', { text: 'SECRET-STORY current illa', uiLang: 'en' }))
    for (const spy of spies) {
      expect(spy.mock.calls.flat().join(' ')).not.toContain('SECRET-STORY')
      spy.mockRestore()
    }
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

  it("accepts a route's form id: the TN sample fills the fallback letter offline", async () => {
    const formId = formForRoute(getRoute('tn_electricity_minnagam')!)
    expect(formId).toBe('fallback_letter')
    const response = await fillPost(
      makeRequest('/api/fill', { text: TN_STORY, formId, values: {}, uiLang: 'ta', formLang: 'en', demo: true }),
    )
    expect(response.status).toBe(200)
    const body = await readJson(response)
    const values = body.values as Record<string, { value: string; status: string }>
    expect(values.closing).toMatchObject({ value: 'கவிதா முருகன், பொன்னேரி', status: 'ok' })
    expect(values.paragraph_what?.status).toBe('ok')
    expect(body.warnings).toBeUndefined() // the recorded letter invents no number or name
    expect(completeJsonMock).not.toHaveBeenCalled()
  })

  it('fills the fallback letter with Tamil as the form language', async () => {
    const formId = formForRoute(getRoute('tn_electricity_minnagam')!)
    const response = await fillPost(
      makeRequest('/api/fill', { text: TN_STORY, formId, values: {}, uiLang: 'en', formLang: 'ta', demo: true }),
    )
    expect(response.status).toBe(200)
    const body = await readJson(response)
    const values = body.values as Record<string, { value: string; status: string }>
    expect(values.paragraph_what?.status).toBe('ok')
    expect(body.warnings).toBeUndefined()
    expect(body.say).toContain('விண்ணப்பதாரர் (பெயர், உறவுமுறை, ஊர், தேதி)') // Tamil labels in the read-back
  })

  it('rejects an unknown form id', async () => {
    const response = await fillPost(
      makeRequest('/api/fill', { text: STORY, formId: 'nope', values: {}, uiLang: 'hi' }),
    )
    expect(response.status).toBe(400)
    expect((await readJson(response)).error).toBe('unknown_form')
  })
})
