import { describe, expect, it } from 'vitest'
import {
  bucketOf, checklistProgress, complaintTitle, countByBucket, filterComplaints, followUpState,
  fromDateInput, mobileLooksValid, shouldOfferEscalation, statusPageUrl, telHref, toDateInput,
} from '../lib/app/dashboardLogic'
import { getRoute } from '../lib/complaints'
import type { SessionRecord } from '../lib/state/reducer'

const base = (o: Partial<SessionRecord>): SessionRecord => ({
  id: 'a', createdAt: '2026-01-01T00:00:00.000Z', formId: null, values: {}, story: '', status: 'filling', ...o,
})
const NOW = Date.parse('2026-03-01T00:00:00.000Z')

describe('dashboard logic', () => {
  it('buckets and counts statuses', () => {
    expect(bucketOf(undefined)).toBe('draft')
    expect(bucketOf('escalated')).toBe('in_progress')
    expect(bucketOf('closed')).toBe('resolved')
    const list = [base({}), base({ trackStatus: 'filed' }), base({ trackStatus: 'escalated' }), base({ trackStatus: 'in_progress' }), base({ trackStatus: 'resolved' })]
    expect(countByBucket(list)).toEqual({ draft: 1, filed: 1, in_progress: 2, resolved: 1 })
  })

  it('filters by bucket, person and search text', () => {
    const list = [
      base({ id: '1', story: 'power cut every night', onBehalfOf: 'Ram Dei' }),
      base({ id: '2', trackStatus: 'filed', referenceNo: 'TN-998', routeId: 'tn_electricity_minnagam' }),
    ]
    const f = { bucket: 'all' as const, query: '', person: '' }
    expect(filterComplaints(list, f, 'en')).toHaveLength(2)
    expect(filterComplaints(list, { ...f, bucket: 'filed' }, 'en').map((s) => s.id)).toEqual(['2'])
    expect(filterComplaints(list, { ...f, person: 'Ram Dei' }, 'en').map((s) => s.id)).toEqual(['1'])
    expect(filterComplaints(list, { ...f, query: 'tn-998' }, 'en').map((s) => s.id)).toEqual(['2'])
    expect(filterComplaints(list, { ...f, query: 'nothing here' }, 'en')).toEqual([])
  })

  it('titles: route title in UI language, else story excerpt', () => {
    const route = getRoute('tn_electricity_minnagam')!
    expect(complaintTitle(base({ routeId: route.id }), 'ta')).toEqual({ text: route.titles.ta, routeLang: true })
    const long = complaintTitle(base({ story: 'x '.repeat(100) }), 'en')
    expect(long.routeLang).toBe(false)
    expect(long.text.length).toBeLessThanOrEqual(71)
  })

  it('follow-up state', () => {
    expect(followUpState(base({}), NOW)).toBeNull()
    expect(followUpState(base({ followUpAt: '2026-02-01T00:00:00.000Z' }), NOW)).toBe('due')
    expect(followUpState(base({ followUpAt: '2026-04-01T00:00:00.000Z' }), NOW)).toBe('upcoming')
    expect(followUpState(base({ followUpAt: '2026-02-01T00:00:00.000Z', trackStatus: 'resolved' }), NOW)).toBeNull()
  })

  it('date input round trip', () => {
    expect(toDateInput(fromDateInput('2026-03-05'))).toBe('2026-03-05')
    expect(fromDateInput('')).toBeUndefined()
    expect(toDateInput(undefined)).toBe('')
  })

  it('offers escalation when escalated or in progress for over 15 days', () => {
    const route = getRoute('tn_electricity_minnagam')
    const old = base({ trackStatus: 'in_progress', filedAt: '2026-01-01T00:00:00.000Z' })
    expect(shouldOfferEscalation(old, route, NOW)).toBe(true)
    expect(shouldOfferEscalation(base({ trackStatus: 'in_progress', filedAt: '2026-02-25T00:00:00.000Z' }), route, NOW)).toBe(false)
    expect(shouldOfferEscalation(base({ trackStatus: 'escalated' }), route, NOW)).toBe(true)
    expect(shouldOfferEscalation(base({ trackStatus: 'filed', filedAt: '2026-01-01T00:00:00.000Z' }), route, NOW)).toBe(false)
    expect(shouldOfferEscalation(old, undefined, NOW)).toBe(false)
  })

  it('checklist progress counts ticked official or general items', () => {
    const route = getRoute('tn_electricity_minnagam')!
    expect(checklistProgress(base({}), undefined)).toBeNull()
    const p0 = checklistProgress(base({}), route)!
    expect(p0.done).toBe(0)
    expect(p0.total).toBeGreaterThan(0)
    const p1 = checklistProgress(base({ checklist: { details: { name_contact: true }, documents: { doc_0: true } } }), route)!
    expect(p1.done).toBeGreaterThanOrEqual(1)
  })

  it('links and phone helpers', () => {
    expect(telHref('94987 94987')).toBe('tel:9498794987')
    expect(telHref('+91 44-2538 3333')).toBe('tel:+914425383333')
    expect(statusPageUrl(undefined)).toBeUndefined()
    expect(statusPageUrl(getRoute('tn_electricity_minnagam'))).toMatch(/^https:/)
  })

  it('mobile check is gentle', () => {
    expect(mobileLooksValid('')).toBe(true)
    expect(mobileLooksValid('98765 43210')).toBe(true)
    expect(mobileLooksValid('+91 9876543210')).toBe(true)
    expect(mobileLooksValid('12345')).toBe(false)
  })
})
