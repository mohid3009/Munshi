// Session (complaint) and settings storage (PRD 10.2): IndexedDB via idb-keyval.
// Citizen data lives only on the device. Complaints are kept until the user
// deletes them, or until settings.retentionDays passes since their last
// activity; drafts with no story are purged after 24 hours.
import { clear, createStore, del, get, keys, set, type UseStore } from 'idb-keyval'
import type { AppMode, CitizenProfile, SessionRecord, WriterProfile } from '../state/reducer'
import { lastActivity, normaliseSession } from '../complaints/model'
import type { Locales } from '../i18n'
import { isFormLang, type FormLang } from '../ai/forms'

const settingsStore: UseStore = createStore('munshi-settings', 'settings') // own database: two stores in one idb-keyval database never both get created
const sessionsStore: UseStore = createStore('munshi', 'sessions')

const DAY_MS = 24 * 60 * 60 * 1000

export type TextSize = '100' | '125' | '150'
export type RetentionDays = null | 30 | 90 | 365

export interface AppSettings {
  uiLang: Locales | null
  formLang: FormLang
  /** null until setup picks one; the UI treats null as 'citizen'. */
  mode: AppMode | null
  citizenProfile: CitizenProfile
  /** Only used in writer mode. */
  writer: WriterProfile | null
  voiceOn: boolean
  /** The user agreed to send voice to Wispr Flow (Flow engine only). */
  voiceConsent: boolean
  textSize: TextSize
  /** null = keep complaints until deleted. */
  retentionDays: RetentionDays
}

export const DEFAULT_SETTINGS: AppSettings = {
  uiLang: null,
  formLang: 'hi',
  mode: null,
  citizenProfile: {},
  writer: null,
  voiceOn: true,
  voiceConsent: false,
  textSize: '100',
  retentionDays: null,
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const stored = (await get('settings', settingsStore)) as Partial<AppSettings> | undefined
    const merged = { ...DEFAULT_SETTINGS, ...stored }
    return isFormLang(merged.formLang) ? merged : { ...merged, formLang: DEFAULT_SETTINGS.formLang }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export async function saveSettings(patch: Partial<AppSettings>): Promise<void> {
  const current = await loadSettings()
  try {
    await set('settings', { ...current, ...patch }, settingsStore)
  } catch {
    // Private mode or storage full: the app keeps working for this visit.
  }
}

export async function saveSession(session: SessionRecord): Promise<void> {
  try {
    await set(session.id, session, sessionsStore)
  } catch {
    // Same as above: sessions are best-effort on this device.
  }
}

export async function deleteSession(id: string): Promise<void> {
  try {
    await del(id, sessionsStore)
  } catch {
    // ignore
  }
}

export const deleteComplaint = deleteSession

/** A draft nobody told the assistant anything about yet. */
function isEmptyDraft(s: SessionRecord): boolean {
  return s.story.trim() === '' && (s.trackStatus ?? 'draft') === 'draft'
}

/** Whether a stored record should be purged now. */
export function isExpired(s: SessionRecord, now: number, retentionDays: RetentionDays): boolean {
  const created = Date.parse(s.createdAt)
  // An empty draft with an unreadable date could never be purged otherwise.
  if (isEmptyDraft(s) && (!Number.isFinite(created) || now - created > DAY_MS)) return true
  if (retentionDays === null) return false
  const last = lastActivity(s)
  return Number.isFinite(last) && now - last > retentionDays * DAY_MS
}

/**
 * All stored sessions/complaints, newest first, normalised (old records get
 * the complaint defaults). Purges per isExpired on the way.
 */
export async function listSessions(now: number = Date.now()): Promise<SessionRecord[]> {
  try {
    const { retentionDays } = await loadSettings()
    const ids = (await keys(sessionsStore)) as string[]
    const sessions: SessionRecord[] = []
    for (const id of ids) {
      const raw = (await get(id, sessionsStore)) as (Partial<SessionRecord> & { id: string }) | undefined
      if (!raw) continue
      const session = normaliseSession({ ...raw, id: raw.id ?? id })
      if (isExpired(session, now, retentionDays)) {
        await del(id, sessionsStore)
        continue
      }
      sessions.push(session)
    }
    const time = (s: SessionRecord) => Date.parse(s.createdAt) || 0
    return sessions.sort((a, b) => time(b) - time(a))
  } catch {
    return []
  }
}

export const listComplaints = listSessions

/** One stored complaint, normalised; null when absent. */
export async function getComplaint(id: string): Promise<SessionRecord | null> {
  try {
    const raw = (await get(id, sessionsStore)) as (Partial<SessionRecord> & { id: string }) | undefined
    return raw ? normaliseSession({ ...raw, id: raw.id ?? id }) : null
  } catch {
    return null
  }
}

/**
 * Merge a patch into a stored complaint and save it. Returns the saved record,
 * or null when it does not exist. For status changes with a timeline entry,
 * build the patch with setStatus()/addTimeline() from lib/complaints/model.
 */
export async function updateComplaint(
  id: string,
  patch: Partial<Omit<SessionRecord, 'id'>>,
): Promise<SessionRecord | null> {
  const current = await getComplaint(id)
  if (!current) return null
  const next: SessionRecord = { ...current, ...patch, id }
  await saveSession(next)
  return next
}

/** Delete expired sessions (listSessions does the purge). */
export async function purgeExpired(): Promise<void> {
  await listSessions()
}

export async function clearAllSessions(): Promise<void> {
  try {
    await clear(sessionsStore)
  } catch {
    // ignore
  }
}

export function makeSessionId(): string {
  return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}
