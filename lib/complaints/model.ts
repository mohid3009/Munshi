// Complaint tracking model: types and pure helpers over SessionRecord.
// A complaint IS a session (lib/state/reducer.ts) with the optional tracking
// fields filled in. Pure TypeScript: no React, no IndexedDB, no clock — every
// timestamp arrives as an argument. See docs/COMPLAINT-MODEL.md.
import type { SessionRecord } from '../state/reducer'
import type { ComplaintRoute } from './schema'

export const COMPLAINT_STATUSES = ['draft', 'filed', 'in_progress', 'resolved', 'escalated', 'closed'] as const
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number]

export type TimelineKind = 'created' | 'status' | 'note' | 'filed' | 'escalated' | 'followup'

export interface TimelineEvent {
  id: string
  at: string // ISO 8601
  kind: TimelineKind
  text?: string
  status?: ComplaintStatus
}

export type ChecklistGroup = 'details' | 'documents'

/** What the citizen ticked on the checklist screen, keyed by item key. */
export interface ChecklistState {
  details: Record<string, boolean>
  documents: Record<string, boolean>
}

/** The generic letter used when a route has no form of its own. */
export const FALLBACK_FORM_ID = 'fallback_letter'

export function formForRoute(route: Pick<ComplaintRoute, 'formIds'>): string {
  return route.formIds[0] ?? FALLBACK_FORM_ID
}

/**
 * Defaults for a stored record, so sessions saved before the complaint model
 * still load. The only place defaults are applied (the store calls it on read).
 */
export function normaliseSession(raw: Partial<SessionRecord> & { id: string }): SessionRecord {
  return {
    ...raw,
    id: raw.id,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : '',
    formId: raw.formId ?? null,
    values: raw.values ?? {},
    story: typeof raw.story === 'string' ? raw.story : '',
    status: raw.status === 'printed' ? 'printed' : 'filling',
    trackStatus: raw.trackStatus ?? 'draft',
    timeline: Array.isArray(raw.timeline) ? raw.timeline : [],
    checklist: {
      details: raw.checklist?.details ?? {},
      documents: raw.checklist?.documents ?? {},
    },
  }
}

/** Append a timeline event. Ids are e1, e2, ... in order (timelines only grow). */
export function addTimeline(session: SessionRecord, event: Omit<TimelineEvent, 'id'>): SessionRecord {
  const timeline = session.timeline ?? []
  return { ...session, timeline: [...timeline, { id: `e${timeline.length + 1}`, ...event }] }
}

/** Change the tracking status and log it. Same status: the same object back. */
export function setStatus(session: SessionRecord, status: ComplaintStatus, at: string, text?: string): SessionRecord {
  if ((session.trackStatus ?? 'draft') === status) return session
  const kind: TimelineKind = status === 'escalated' ? 'escalated' : 'status'
  return addTimeline({ ...session, trackStatus: status }, { at, kind, status, ...(text ? { text } : {}) })
}

/** Tick or untick one checklist item; `done` omitted flips it. */
export function toggleChecklist(session: SessionRecord, group: ChecklistGroup, key: string, done?: boolean): SessionRecord {
  const checklist = session.checklist ?? { details: {}, documents: {} }
  const next = done ?? !checklist[group][key]
  return { ...session, checklist: { ...checklist, [group]: { ...checklist[group], [key]: next } } }
}

/** Whole days from `iso` to `now`; null when the date is unreadable. */
export function daysSince(iso: string | undefined, now: number | Date): number | null {
  const then = iso ? Date.parse(iso) : NaN
  if (!Number.isFinite(then)) return null
  return Math.floor((Number(now) - then) / 86_400_000)
}

/** A follow-up date has passed and the complaint is still open. */
export function isFollowUpDue(session: SessionRecord, now: number | Date): boolean {
  if (!session.followUpAt) return false
  if (session.trackStatus === 'resolved' || session.trackStatus === 'closed') return false
  const due = Date.parse(session.followUpAt)
  return Number.isFinite(due) && Number(now) >= due
}

/** Latest moment anything happened to the record (for retention). */
export function lastActivity(session: SessionRecord): number {
  const times = [session.createdAt, session.filedAt, ...(session.timeline ?? []).map((e) => e.at)]
    .map((t) => (t ? Date.parse(t) : NaN))
    .filter(Number.isFinite)
  return times.length > 0 ? Math.max(...times) : NaN
}
