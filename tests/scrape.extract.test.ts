import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  USER_AGENT, buildDraft, createRateLimiter, extractPage, extractPhones, isAllowed, parseRobots, reviewChecklist,
} from '../scripts/lib/extract.mjs'

const ROBOTS = `
# comment
User-agent: *
Disallow: /private/
Disallow: /*.pdf$
Allow: /private/public-notice

User-agent: MunshiResearchBot
User-agent: OtherBot
Disallow: /forms/
Crawl-delay: 5

User-agent: BadBot
Disallow: /
`

describe('robots.txt', () => {
  it('uses the group naming our bot over "*"', () => {
    const robots = parseRobots(ROBOTS, USER_AGENT)
    expect(robots.crawlDelay).toBe(5)
    expect(isAllowed(robots, '/forms/apply')).toBe(false)
    expect(isAllowed(robots, '/private/x')).toBe(true) // the * group does not apply to us
  })

  it('falls back to "*" with longest match and Allow on ties', () => {
    const robots = parseRobots(ROBOTS, 'SomeoneElse/1.0')
    expect(isAllowed(robots, '/private/secret')).toBe(false)
    expect(isAllowed(robots, '/private/public-notice')).toBe(true)
    expect(isAllowed(robots, '/files/a.pdf')).toBe(false)
    expect(isAllowed(robots, '/files/a.pdf?x=1')).toBe(true) // $ anchors the end
    expect(isAllowed(robots, '/home')).toBe(true)
  })

  it('blocks everything for Disallow: / and allows everything for empty or missing rules', () => {
    expect(isAllowed(parseRobots(ROBOTS, 'BadBot'), '/')).toBe(false)
    expect(isAllowed(parseRobots('User-agent: *\nDisallow:\n'), '/anything')).toBe(true)
    expect(isAllowed(parseRobots(''), '/anything')).toBe(true)
  })
})

describe('rate limiter', () => {
  function fakeClock() {
    let t = 0
    const sleeps: number[] = []
    return { now: () => t, sleep: async (ms: number) => { sleeps.push(ms); t += ms }, advance: (ms: number) => { t += ms }, sleeps }
  }

  it('waits at least the interval between requests', async () => {
    const clock = fakeClock()
    const limiter = createRateLimiter({ minIntervalMs: 2000, maxPages: 20, now: clock.now, sleep: clock.sleep })
    await limiter.acquire()
    await limiter.acquire()
    clock.advance(500)
    await limiter.acquire()
    clock.advance(3000)
    await limiter.acquire()
    expect(clock.sleeps).toEqual([2000, 1500])
    expect(limiter.count).toBe(4)
  })

  it('refuses past the page cap', async () => {
    const clock = fakeClock()
    const limiter = createRateLimiter({ minIntervalMs: 2000, maxPages: 2, now: clock.now, sleep: clock.sleep })
    await limiter.acquire()
    await limiter.acquire()
    await expect(limiter.acquire()).rejects.toThrow(/page cap/)
  })
})

describe('HTML extraction (made-up fixture)', () => {
  const html = fs.readFileSync(path.join(__dirname, 'fixtures', 'scrape-sample.html'), 'utf8')
  const page = extractPage(html, 'https://example.invalid/water/')

  it('reads title and headings with entities decoded', () => {
    expect(page.title).toBe('Sample Grievance Cell & Help Desk')
    expect(page.headings).toEqual([
      { level: 'h1', text: 'Sample Water Board' },
      { level: 'h2', text: 'How to apply for a new connection' },
      { level: 'h3', text: 'Contact' },
    ])
  })

  it('lists items and resolves links, dropping javascript: links', () => {
    expect(page.listItems).toHaveLength(4)
    expect(page.links.map((l: { href: string }) => l.href)).toEqual([
      'mailto:help@example.invalid',
      'https://example.invalid/complaints/new',
      'https://example.invalid/status?id=1',
    ])
  })

  it('finds phones as printed, ignores script/style and dates', () => {
    expect(page.phones.sort()).toEqual(['044-1111 2222', '1234', '1800 000 0000'].sort())
    expect(page.emails).toEqual(['help@example.invalid'])
  })

  it('keeps sentences near keywords', () => {
    const texts = page.snippets.map((s: { text: string }) => s.text)
    expect(texts).toContain('Documents required: a copy of the property tax receipt and an ID proof.')
    expect(texts).toContain('The fee is Rs. 50.')
    expect(texts.some((t: string) => t.startsWith('Eligibility'))).toBe(true)
  })

  it('does not treat the start of a long number as a short code', () => {
    expect(extractPhones('Call 044-4567 4567 now')).toEqual(['044-4567 4567'])
    expect(extractPhones('Dial 1100 for help')).toEqual(['1100'])
  })

  it('builds an unverified draft and a review checklist', () => {
    const draft = buildDraft('https://example.invalid/water/', page, '2026-11-30')
    expect(draft.source).toMatchObject({ verified: false, retrievedAt: '2026-11-30' })
    expect(draft.draft).toBe(true)
    expect(reviewChecklist(draft)).toContain('verified: false')
  })
})
