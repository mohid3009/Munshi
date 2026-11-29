#!/usr/bin/env node
// Build-time evidence scraper, run on demand by a human (never by the app).
// Usage: node scripts/scrape-forms.mjs <url> [<url> ...] [--out complaints/_draft/<name>.json]
// Obeys robots.txt, >= 2 s between requests, max 20 pages per run. Writes
// DRAFTS to complaints/_draft/ only; a human writes complaints/tn/*.json.
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import {
  USER_AGENT, buildDraft, createRateLimiter, extractPage, isAllowed, parseRobots, reviewChecklist,
} from './lib/extract.mjs'

const DRAFT_DIR = path.resolve('complaints', '_draft')
const MAX_PAGES = 20

function parseArgs(argv) {
  const urls = []
  let out
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') out = argv[++i]
    else urls.push(argv[i])
  }
  return { urls, out }
}

function draftPath(url, out) {
  const target = path.resolve(out ?? path.join(DRAFT_DIR, `${new URL(url).hostname}${new URL(url).pathname}`.replace(/[^a-z0-9]+/gi, '_') + '.json'))
  if (!target.startsWith(DRAFT_DIR + path.sep)) throw new Error(`refusing to write outside ${DRAFT_DIR}: ${target}`)
  return target
}

async function main() {
  const { urls, out } = parseArgs(process.argv.slice(2))
  if (urls.length === 0) {
    console.error('Usage: node scripts/scrape-forms.mjs <url> [<url> ...] [--out complaints/_draft/<name>.json]')
    process.exit(2)
  }
  if (out && urls.length > 1) throw new Error('--out takes a single URL')
  // robots.txt fetches count toward the cap: every request is a page.
  const limiter = createRateLimiter({ minIntervalMs: 2000, maxPages: MAX_PAGES })
  const robotsCache = new Map()
  const get = async (url) => {
    await limiter.acquire()
    return fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,text/plain' }, redirect: 'follow' })
  }

  for (const raw of urls) {
    const url = new URL(raw)
    if (url.protocol !== 'https:') throw new Error(`https only: ${raw}`)
    if (!robotsCache.has(url.origin)) {
      const res = await get(`${url.origin}/robots.txt`)
      // 4xx: no robots file, crawling allowed. 5xx or network trouble: stay out.
      if (res.status >= 500) throw new Error(`robots.txt ${res.status} for ${url.origin}; not scraping`)
      robotsCache.set(url.origin, parseRobots(res.ok ? await res.text() : ''))
    }
    const robots = robotsCache.get(url.origin)
    if (!isAllowed(robots, url.pathname + url.search)) {
      console.error(`robots.txt disallows ${url.href}; skipped`)
      continue
    }
    if (robots.crawlDelay && robots.crawlDelay * 1000 > 2000) {
      await new Promise((resolve) => setTimeout(resolve, robots.crawlDelay * 1000 - 2000))
    }
    const res = await get(url.href)
    if (!res.ok) {
      console.error(`${res.status} for ${url.href}; skipped`)
      continue
    }
    const draft = buildDraft(res.url || url.href, extractPage(await res.text(), res.url || url.href))
    const file = draftPath(url.href, out)
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, JSON.stringify(draft, null, 2) + '\n')
    console.log(`\nDraft written: ${path.relative(process.cwd(), file)}\n${reviewChecklist(draft)}`)
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
