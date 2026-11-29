// Complaint model helpers, checklist builder and the keyword ranker.
import { describe, expect, it } from 'vitest'
import {
  addTimeline,
  checklistForRoute,
  COMPLAINT_ROUTES,
  daysSince,
  formForRoute,
  GENERAL_CHECKLIST,
  getRoute,
  isFollowUpDue,
  keywordConfidence,
  normaliseSession,
  rankRoutes,
  setStatus,
  suggestRoutesLocally,
  toggleChecklist,
} from '../lib/complaints'
import type { SessionRecord } from '../lib/state/reducer'

const base: SessionRecord = normaliseSession({ id: 'c1', createdAt: '2026-11-01T00:00:00Z', story: 's' })

describe('normaliseSession', () => {
  it('fills defaults for a record stored before the complaint model', () => {
    const old = { id: 's1', createdAt: '2026-11-29T10:00:00Z', formId: 'f', values: {}, story: 'x', status: 'printed' as const }
    expect(normaliseSession(old)).toEqual({
      ...old,
      trackStatus: 'draft',
      timeline: [],
      checklist: { details: {}, documents: {} },
    })
  })
  it('survives a damaged record', () => {
    const n = normaliseSession({ id: 'z' })
    expect(n).toMatchObject({ id: 'z', createdAt: '', formId: null, values: {}, story: '', status: 'filling' })
  })
  it('keeps the tracking fields it finds', () => {
    const n = normaliseSession({ ...base, trackStatus: 'resolved', referenceNo: 'R1', checklist: { details: { a: true }, documents: {} } })
    expect(n).toMatchObject({ trackStatus: 'resolved', referenceNo: 'R1', checklist: { details: { a: true } } })
  })
})

describe('timeline helpers', () => {
  it('addTimeline numbers events e1, e2 and never mutates', () => {
    const one = addTimeline(base, { at: 'a', kind: 'created' })
    const two = addTimeline(one, { at: 'b', kind: 'note', text: 'hi' })
    expect(two.timeline?.map((e) => e.id)).toEqual(['e1', 'e2'])
    expect(base.timeline).toEqual([])
  })
  it('setStatus logs a change, ignores the same status', () => {
    const s = setStatus(base, 'filed', 't1')
    expect(s.trackStatus).toBe('filed')
    expect(s.timeline?.at(-1)).toMatchObject({ kind: 'status', status: 'filed', at: 't1' })
    expect(setStatus(s, 'filed', 't2')).toBe(s)
    expect(setStatus(s, 'escalated', 't3', 'to CGRF').timeline?.at(-1)).toMatchObject({ kind: 'escalated', text: 'to CGRF' })
  })
  it('toggleChecklist flips or sets', () => {
    const on = toggleChecklist(base, 'documents', 'doc_0')
    expect(on.checklist?.documents.doc_0).toBe(true)
    expect(toggleChecklist(on, 'documents', 'doc_0').checklist?.documents.doc_0).toBe(false)
    expect(toggleChecklist(on, 'documents', 'doc_0', true).checklist?.documents.doc_0).toBe(true)
  })
  it('daysSince counts whole days, null for bad dates', () => {
    expect(daysSince('2026-11-01T00:00:00Z', Date.parse('2026-11-04T12:00:00Z'))).toBe(3)
    expect(daysSince('nope', Date.now())).toBeNull()
    expect(daysSince(undefined, Date.now())).toBeNull()
  })
  it('isFollowUpDue only for open complaints past the date', () => {
    const s = { ...base, trackStatus: 'filed' as const, followUpAt: '2026-11-10T00:00:00Z' }
    expect(isFollowUpDue(s, Date.parse('2026-11-09T00:00:00Z'))).toBe(false)
    expect(isFollowUpDue(s, Date.parse('2026-11-10T00:00:00Z'))).toBe(true)
    expect(isFollowUpDue({ ...s, trackStatus: 'resolved' }, Date.parse('2026-12-01T00:00:00Z'))).toBe(false)
    expect(isFollowUpDue(base, Date.now())).toBe(false)
  })
})

describe('formForRoute', () => {
  it('uses the route form, else the fallback letter', () => {
    expect(formForRoute({ formIds: ['jansunwai_complaint'] })).toBe('jansunwai_complaint')
    expect(formForRoute({ formIds: [] })).toBe('fallback_letter')
    expect(formForRoute(getRoute('tn_electricity_minnagam')!)).toBe('fallback_letter')
  })
})

describe('checklistForRoute', () => {
  it('a route with no items gets the general checklist, flagged as guidance', () => {
    const c = checklistForRoute(getRoute('tn_electricity_minnagam')!)
    expect(c.details).toEqual({ items: GENERAL_CHECKLIST.details, generalGuidance: true })
    expect(c.documents).toEqual({ items: GENERAL_CHECKLIST.documents, generalGuidance: true })
  })
  it('official items are used per group when the route lists them', () => {
    const pension = getRoute('tn_social_security_pension')!
    const c = checklistForRoute(pension)
    expect(c.documents).toEqual({ items: pension.documents, generalGuidance: false })
    expect(c.details.generalGuidance).toBe(true)
  })
  it('general items are trilingual and flagged', () => {
    expect(GENERAL_CHECKLIST.generalGuidance).toBe(true)
    for (const item of [...GENERAL_CHECKLIST.details, ...GENERAL_CHECKLIST.documents]) {
      expect(item.label.en && item.label.ta && item.label.hi).toBeTruthy()
    }
  })
})

describe('rankRoutes (offline, no LLM)', () => {
  const top = (text: string) => rankRoutes(text, COMPLAINT_ROUTES)[0]
  it.each([
    ['current illa 3 naala', 'tn_electricity_minnagam'],
    ['ration card name thappu', 'tn_ration_pds'],
    ['road la gadda', 'chennai_corporation_grievance'],
    ['police complaint eduka maatranga', 'tn_police_online_complaint'],
    ['மின்சாரமும் இல்லை, மீட்டர் பழுது', 'tn_electricity_minnagam'],
    ['ரேஷன் கடையில் அரிசி கொடுக்கவில்லை', 'tn_ration_pds'],
    ['muthiyor pension varala 2 maasam', 'tn_social_security_pension'],
  ])('%s → %s', (text, id) => {
    expect(top(text)?.route.id).toBe(id)
  })
  it('explains the score with the matched keywords', () => {
    const hit = top('current illa 3 naala')!
    expect(hit.matched).toEqual(['current', 'current illa'])
    expect(hit.score).toBe(3)
    expect(suggestRoutesLocally('current illa 3 naala')[0]).toEqual({
      routeId: 'tn_electricity_minnagam',
      reason: 'Matched: current, current illa',
      confidence: 0.8,
    })
    expect(suggestRoutesLocally('current illa', 'ta')[0]?.reason.startsWith('பொருந்தியவை:')).toBe(true)
  })
  it('Latin keywords match whole words only', () => {
    expect(rankRoutes('first visit to the website', COMPLAINT_ROUTES)).toEqual([])
    expect(rankRoutes('bills not paid', COMPLAINT_ROUTES)[0]?.route.id).toBe('tn_electricity_minnagam')
  })
  it('nothing recognisable → empty', () => {
    expect(rankRoutes('', COMPLAINT_ROUTES)).toEqual([])
    expect(rankRoutes('zzzz qqqq', COMPLAINT_ROUTES)).toEqual([])
  })
  it('at most 3, confidence is transparent and capped', () => {
    expect(rankRoutes('police ration current road water pension', COMPLAINT_ROUTES).length).toBe(3)
    expect([0, 1, 2, 4, 9].map(keywordConfidence)).toEqual([0, 0.6, 0.7, 0.9, 0.9])
  })
})
