import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { COMPLAINT_ROUTES, ComplaintRoute, FALLBACK_ROUTE_ID, getRoute, searchRoutes } from '../lib/complaints'

const DIR = path.join(process.cwd(), 'complaints', 'tn')
const FORMS_DIR = path.join(process.cwd(), 'forms')

const files = fs
  .readdirSync(DIR)
  .filter((name) => name.endsWith('.json'))
  .sort()
  .map((file) => ({ file, raw: JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8')) }))

// Government domains, plus organisations of record whose official sites are
// not on gov.in (the TN e-Governance Agency's CM Helpline, TNEB Ltd's new site).
const ORG_OF_RECORD = ['tnega.org', 'tnebltd.org']
function officialHost(url: string): boolean {
  const host = new URL(url).hostname
  return /\.(gov|nic)\.in$/.test(host) || ORG_OF_RECORD.some((d) => host === d || host.endsWith('.' + d))
}

function allUrls(value: unknown): string[] {
  if (typeof value === 'string') return /^https?:\/\//.test(value) ? [value] : []
  if (value && typeof value === 'object') return Object.values(value).flatMap(allUrls)
  return []
}

describe('complaint routes (complaints/tn)', () => {
  it('validates every file and names it after its id', () => {
    expect(files.length).toBeGreaterThanOrEqual(8)
    for (const { file, raw } of files) {
      const result = ComplaintRoute.safeParse(raw)
      expect(result.success, `${file}: ${result.error?.message}`).toBe(true)
      expect(raw.id).toBe(file.replace(/\.json$/, ''))
    }
  })

  it('loads every file into the catalogue exactly once', () => {
    const ids = COMPLAINT_ROUTES.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect([...ids].sort()).toEqual(files.map(({ raw }) => raw.id).sort())
  })

  it('marks source information verified while keeping translations unreviewed', () => {
    for (const route of COMPLAINT_ROUTES) {
      expect(route.source.verified, route.id).toBe(true)
      expect(route.translationReviewed, route.id).toBe(false)
    }
  })

  it('cites an official https page, retrieved on a real date', () => {
    for (const route of COMPLAINT_ROUTES) {
      expect(route.source.url, route.id).toMatch(/^https:\/\//)
      expect(officialHost(route.source.url), `${route.id}: ${route.source.url}`).toBe(true)
      expect(Number.isNaN(Date.parse(route.source.retrievedAt))).toBe(false)
      expect(route.source.notes.length).toBeGreaterThan(20)
    }
  })

  it('links only to official https hosts anywhere in the route', () => {
    for (const route of COMPLAINT_ROUTES) {
      for (const url of allUrls(route)) {
        expect(url, route.id).toMatch(/^https:\/\//)
        expect(officialHost(url), `${route.id}: ${url}`).toBe(true)
      }
    }
  })

  it('has no blank text in any language', () => {
    const blanks = (value: unknown, at: string): string[] => {
      if (typeof value === 'string') return value.trim() ? [] : [at]
      if (value && typeof value === 'object')
        return Object.entries(value).flatMap(([k, v]) => blanks(v, `${at}.${k}`))
      return []
    }
    for (const route of COMPLAINT_ROUTES) expect(blanks(route, route.id)).toEqual([])
  })

  it('writes Tamil in Tamil script and Hindi in Devanagari', () => {
    for (const route of COMPLAINT_ROUTES) {
      expect(route.titles.ta, route.id).toMatch(/[஀-௿]/)
      expect(route.summary.ta, route.id).toMatch(/[஀-௿]/)
      expect(route.titles.hi, route.id).toMatch(/[ऀ-ॿ]/)
      expect(route.summary.hi, route.id).toMatch(/[ऀ-ॿ]/)
      expect(route.keywords.some((k) => /[஀-௿]/.test(k)), `${route.id} Tamil keywords`).toBe(true)
    }
  })

  it('refers only to forms that exist', () => {
    const formIds = new Set(fs.readdirSync(FORMS_DIR).map((f) => f.replace(/\.json$/, '')))
    for (const route of COMPLAINT_ROUTES) {
      for (const id of route.formIds) expect(formIds.has(id), `${route.id} -> ${id}`).toBe(true)
    }
    expect(getRoute(FALLBACK_ROUTE_ID)?.formIds).toEqual(['fallback_letter'])
  })

  it('rejects a non-office channel with no contact point', () => {
    const route = structuredClone(files[0].raw)
    route.channels = [{ type: 'helpline', label: route.titles }]
    expect(ComplaintRoute.safeParse(route).success).toBe(false)
  })
})

describe('searchRoutes', () => {
  it('matches English, Tamil and Tanglish', () => {
    expect(searchRoutes('my ration card rice not given')[0]?.id).toBe('tn_ration_pds')
    expect(searchRoutes('மின்தடை இரண்டு நாளாக')[0]?.id).toBe('tn_electricity_minnagam')
    expect(searchRoutes('patta maaruthal pending')[0]?.id).toBe('tn_land_records_patta')
    expect(searchRoutes('old age pension stopped')[0]?.id).toBe('tn_social_security_pension')
  })

  it('returns nothing for empty or unrelated text', () => {
    expect(searchRoutes('')).toEqual([])
    expect(searchRoutes('zzzz qqqq')).toEqual([])
  })
})
