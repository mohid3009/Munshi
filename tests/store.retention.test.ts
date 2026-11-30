// Store retention and normalisation with an in-memory idb-keyval.
import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = new Map<string, Map<string, unknown>>()
vi.mock('idb-keyval', () => {
  const bucket = (store: unknown) => {
    const name = store as string
    if (!db.has(name)) db.set(name, new Map())
    return db.get(name)!
  }
  return {
    createStore: (_db: string, name: string) => name,
    get: async (k: string, s: unknown) => bucket(s).get(k),
    set: async (k: string, v: unknown, s: unknown) => void bucket(s).set(k, structuredClone(v)),
    del: async (k: string, s: unknown) => void bucket(s).delete(k),
    keys: async (s: unknown) => [...bucket(s).keys()],
    clear: async (s: unknown) => bucket(s).clear(),
  }
})

import {
  deleteComplaint,
  getComplaint,
  isExpired,
  listComplaints,
  loadSettings,
  saveSession,
  saveSettings,
  updateComplaint,
} from '../lib/session/store'
import type { SessionRecord } from '../lib/state/reducer'

const NOW = Date.parse('2026-11-30T12:00:00Z')
const DAY = 86_400_000
const ago = (days: number) => new Date(NOW - days * DAY).toISOString()
const rec = (id: string, over: Partial<SessionRecord>): SessionRecord => ({
  id, createdAt: ago(0), formId: null, values: {}, story: 'story', status: 'filling', ...over,
})

beforeEach(() => db.clear())

describe('settings', () => {
  it('defaults include mode, citizen profile and retention', async () => {
    const s = await loadSettings()
    expect(s).toMatchObject({ mode: null, citizenProfile: {}, retentionDays: null, writer: null })
  })
  it('old stored settings gain the new defaults', async () => {
    await saveSettings({ uiLang: 'ta' })
    db.get('settings')!.set('settings', { uiLang: 'ta', formLang: 'en' }) // as an older build saved it
    expect(await loadSettings()).toMatchObject({ uiLang: 'ta', formLang: 'en', mode: null, retentionDays: null })
  })
  it('persists Tamil as the form language', async () => {
    await saveSettings({ formLang: 'ta' })
    expect((await loadSettings()).formLang).toBe('ta')
  })
  it('falls back to the default form language for an unknown stored value', async () => {
    await saveSettings({ uiLang: 'en' })
    db.get('settings')!.set('settings', { uiLang: 'en', formLang: 'ur' })
    expect((await loadSettings()).formLang).toBe('hi')
  })
})

describe('listComplaints retention', () => {
  it('keeps complaints with a story past 24 h when retention is off', async () => {
    await saveSession(rec('old', { createdAt: ago(200), trackStatus: 'filed' }))
    await saveSession(rec('oldDraft', { createdAt: ago(3) }))
    expect((await listComplaints(NOW)).map((s) => s.id).sort()).toEqual(['old', 'oldDraft'])
  })
  it('purges empty drafts after 24 h, and unreadable empty drafts', async () => {
    await saveSession(rec('empty', { createdAt: ago(2), story: '' }))
    await saveSession(rec('fresh', { createdAt: ago(0.5), story: '' }))
    await saveSession(rec('bad', { createdAt: 'nope', story: '' }))
    await saveSession(rec('badButReal', { createdAt: 'nope' }))
    expect((await listComplaints(NOW)).map((s) => s.id).sort()).toEqual(['badButReal', 'fresh'])
    expect(db.get('sessions')!.has('empty')).toBe(false)
  })
  it('applies retentionDays to last activity', async () => {
    await saveSettings({ retentionDays: 30 })
    await saveSession(rec('stale', { createdAt: ago(40) }))
    await saveSession(rec('active', { createdAt: ago(40), timeline: [{ id: 'e1', at: ago(5), kind: 'note' }] }))
    expect((await listComplaints(NOW)).map((s) => s.id)).toEqual(['active'])
  })
  it('returns normalised records, newest first', async () => {
    await saveSession(rec('a', { createdAt: ago(2) }))
    await saveSession(rec('b', { createdAt: ago(1) }))
    const list = await listComplaints(NOW)
    expect(list.map((s) => s.id)).toEqual(['b', 'a'])
    expect(list[0]).toMatchObject({ trackStatus: 'draft', timeline: [], checklist: { details: {}, documents: {} } })
  })
  it('isExpired is pure', () => {
    expect(isExpired(rec('x', { createdAt: ago(400), trackStatus: 'closed' }), NOW, null)).toBe(false)
    expect(isExpired(rec('x', { createdAt: ago(400), trackStatus: 'closed' }), NOW, 365)).toBe(true)
  })
})

describe('updateComplaint / deleteComplaint', () => {
  it('merges a patch into the stored record', async () => {
    await saveSession(rec('c', {}))
    const saved = await updateComplaint('c', { referenceNo: 'R9', trackStatus: 'in_progress' })
    expect(saved).toMatchObject({ id: 'c', referenceNo: 'R9', trackStatus: 'in_progress', story: 'story' })
    expect(await getComplaint('c')).toMatchObject({ referenceNo: 'R9' })
  })
  it('null for a missing id; delete removes it', async () => {
    expect(await updateComplaint('nope', { title: 't' })).toBeNull()
    await saveSession(rec('d', {}))
    await deleteComplaint('d')
    expect(await getComplaint('d')).toBeNull()
  })
})
