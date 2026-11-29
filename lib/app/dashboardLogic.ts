// Pure helpers for the dashboard and complaint detail screens (no React, no clock:
// `now` is always an argument). See docs/COMPLAINT-MODEL.md.
import type { SessionRecord } from '../state/reducer'
import {
  checklistForRoute,
  daysSince,
  documentKey,
  getRoute,
  isFollowUpDue,
  type ComplaintRoute,
  type ComplaintStatus,
  type Trilingual,
} from '../complaints'

/** The four groups the summary strip and the filter show. escalated counts as in progress; closed as resolved. */
export const BUCKETS = ['draft', 'filed', 'in_progress', 'resolved'] as const
export type Bucket = (typeof BUCKETS)[number]

export function bucketOf(status: ComplaintStatus | undefined): Bucket {
  switch (status ?? 'draft') {
    case 'draft':
      return 'draft'
    case 'filed':
      return 'filed'
    case 'in_progress':
    case 'escalated':
      return 'in_progress'
    default:
      return 'resolved'
  }
}

export function countByBucket(list: readonly SessionRecord[]): Record<Bucket, number> {
  const out: Record<Bucket, number> = { draft: 0, filed: 0, in_progress: 0, resolved: 0 }
  for (const s of list) out[bucketOf(s.trackStatus)]++
  return out
}

export function pick(text: Trilingual, lang: 'en' | 'ta' | 'hi'): string {
  return text[lang] || text.en
}

/** Route title in the UI language, else the user's own title, else a story excerpt, else ''. */
export function complaintTitle(s: SessionRecord, lang: 'en' | 'ta' | 'hi'): { text: string; routeLang: boolean } {
  const route = s.routeId ? getRoute(s.routeId) : undefined
  if (route) return { text: pick(route.titles, lang), routeLang: true }
  if (s.title?.trim()) return { text: s.title.trim(), routeLang: false }
  const story = s.story.trim().replace(/\s+/g, ' ')
  return { text: story.length > 70 ? `${story.slice(0, 70).trimEnd()}…` : story, routeLang: false }
}

export interface Filter {
  bucket: Bucket | 'all'
  query: string
  /** Writer mode: exact onBehalfOf, or '' for everyone. */
  person: string
}

export function filterComplaints(list: readonly SessionRecord[], f: Filter, lang: 'en' | 'ta' | 'hi'): SessionRecord[] {
  const q = f.query.trim().toLowerCase()
  return list.filter((s) => {
    if (f.bucket !== 'all' && bucketOf(s.trackStatus) !== f.bucket) return false
    if (f.person && (s.onBehalfOf ?? '') !== f.person) return false
    if (!q) return true
    const route = s.routeId ? getRoute(s.routeId) : undefined
    const hay = [
      complaintTitle(s, lang).text,
      s.title,
      s.referenceNo,
      s.onBehalfOf,
      s.story,
      route && pick(route.authority.name, lang),
    ]
    return hay.some((h) => h?.toLowerCase().includes(q))
  })
}

export function peopleOf(list: readonly SessionRecord[]): string[] {
  return [...new Set(list.map((s) => s.onBehalfOf?.trim()).filter((p): p is string => !!p))].sort((a, b) => a.localeCompare(b))
}

/** Checklist done/total for the route, or null when the complaint has no route or nothing is ticked yet. */
export function checklistProgress(s: SessionRecord, route: ComplaintRoute | undefined): { done: number; total: number } | null {
  if (!route) return null
  const cl = checklistForRoute(route)
  const keys = {
    details: cl.details.items.map((i) => i.key),
    documents: cl.documents.items.map((_, i) => documentKey(i)),
  }
  const total = keys.details.length + keys.documents.length
  if (total === 0) return null
  const ticks = s.checklist ?? { details: {}, documents: {} }
  const done = keys.details.filter((k) => ticks.details[k]).length + keys.documents.filter((k) => ticks.documents[k]).length
  return { done, total }
}

/** 'due' once the follow-up date has passed on an open complaint; 'upcoming' before; null when none or closed. */
export function followUpState(s: SessionRecord, now: number): 'due' | 'upcoming' | null {
  if (!s.followUpAt || s.trackStatus === 'resolved' || s.trackStatus === 'closed') return null
  return isFollowUpDue(s, now) ? 'due' : 'upcoming'
}

/** yyyy-mm-dd for <input type="date"> from an ISO string; '' when unreadable. */
export function toDateInput(iso: string | undefined): string {
  const t = iso ? Date.parse(iso) : NaN
  if (!Number.isFinite(t)) return ''
  const d = new Date(t)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Local-midnight ISO for a yyyy-mm-dd input value; undefined when empty or invalid. */
export function fromDateInput(v: string): string | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v)
  if (!m) return undefined
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString()
}

/** Days a complaint may sit in progress before the escalation ladder is offered. */
export const ESCALATION_AFTER_DAYS = 15

/** Show the "where to escalate" ladder: escalated, or in progress/filed for more than N days. */
export function shouldOfferEscalation(s: SessionRecord, route: ComplaintRoute | undefined, now: number, after = ESCALATION_AFTER_DAYS): boolean {
  if (!route || route.escalation.length === 0) return false
  const status = s.trackStatus ?? 'draft'
  if (status === 'escalated') return true
  if (status !== 'in_progress') return false
  // Time in the current state: since the latest status event, else since filing.
  const lastStatus = [...(s.timeline ?? [])].reverse().find((e) => e.kind === 'status' || e.kind === 'filed')
  const days = daysSince(lastStatus?.at ?? s.filedAt, now)
  return days !== null && days > after
}

/** tel: href from a printed phone (spaces and dashes dropped). */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}

/** First online channel URL as a fallback when the route has no status-tracking URL. */
export function statusPageUrl(route: ComplaintRoute | undefined): string | undefined {
  if (!route) return undefined
  return route.statusTracking.url ?? route.channels.find((c) => c.type === 'online' && c.url)?.url
}

/** First helpline/phone channel, as printed. */
export function helplinePhone(route: ComplaintRoute | undefined): string | undefined {
  return route?.channels.find((c) => c.phone && (c.type === 'helpline' || c.type === 'whatsapp' || c.type === 'office' || c.type === 'online'))?.phone
}

/** Gentle mobile check: 10 digits once spaces, dashes and a +91/0 prefix are dropped. Empty is fine. */
export function mobileLooksValid(v: string): boolean {
  const digits = v.replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '')
  return digits === '' || /^\d{10}$/.test(digits)
}
