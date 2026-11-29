// Pure helpers for scripts/scrape-forms.mjs. No network, no fs: unit-tested
// against tests/fixtures/scrape-sample.html. Extraction only: never guesses.

export const USER_AGENT =
  'MunshiResearchBot/0.1 (+manual build-time scrape of public grievance pages; human-reviewed; no citizen data)'

export const KEYWORDS = [
  'document', 'required', 'eligib', 'how to apply', 'fee', 'time', 'days', 'helpline', 'complaint', 'grievance',
]

// ---------------------------------------------------------------- robots.txt

/**
 * Parse robots.txt into the rule group that applies to `agent` (the most
 * specific matching User-agent line, else "*"). Returns { allow, disallow, crawlDelay }.
 */
export function parseRobots(text, agent = USER_AGENT) {
  const groups = [] // { agents: string[], rules: {type, path}[], crawlDelay }
  let current = null
  let lastWasAgent = false
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim()
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/)
    if (!m) continue
    const field = m[1].toLowerCase()
    const value = m[2].trim()
    if (field === 'user-agent') {
      if (!lastWasAgent) groups.push((current = { agents: [], rules: [], crawlDelay: undefined }))
      current.agents.push(value.toLowerCase())
      lastWasAgent = true
      continue
    }
    lastWasAgent = false
    if (!current) continue
    if (field === 'allow' || field === 'disallow') current.rules.push({ type: field, path: value })
    if (field === 'crawl-delay' && Number.isFinite(Number(value))) current.crawlDelay = Number(value)
  }
  const ua = agent.toLowerCase()
  let best = null
  let bestLen = -1
  for (const group of groups) {
    for (const name of group.agents) {
      const len = name === '*' ? 0 : ua.includes(name) ? name.length : -1
      if (len > bestLen) [best, bestLen] = [group, len]
    }
  }
  return { rules: best?.rules ?? [], crawlDelay: best?.crawlDelay }
}

function ruleToRegex(path) {
  const anchored = path.endsWith('$')
  const body = (anchored ? path.slice(0, -1) : path)
    .replace(/[.+?^{}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*')
  return new RegExp('^' + body + (anchored ? '$' : ''))
}

/** Longest matching rule wins; Allow wins a tie; empty Disallow allows all. */
export function isAllowed(robots, pathWithQuery) {
  let verdict = true
  let bestLen = -1
  for (const rule of robots.rules) {
    if (rule.path === '') continue
    if (!ruleToRegex(rule.path).test(pathWithQuery)) continue
    const len = rule.path.length
    if (len > bestLen || (len === bestLen && rule.type === 'allow')) {
      bestLen = len
      verdict = rule.type === 'allow'
    }
  }
  return verdict
}

// ------------------------------------------------------------- rate limiting

/**
 * Enforces a minimum gap between requests and a per-run page cap.
 * `now` and `sleep` are injectable so tests run without real waiting.
 */
export function createRateLimiter({
  minIntervalMs = 2000,
  maxPages = 20,
  now = () => Date.now(),
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
} = {}) {
  let last = -Infinity
  let count = 0
  return {
    get count() {
      return count
    },
    async acquire() {
      if (count >= maxPages) throw new Error(`page cap reached (${maxPages} per run)`)
      const wait = last + minIntervalMs - now()
      if (wait > 0) await sleep(wait)
      last = now()
      count += 1
    },
  }
}

// ------------------------------------------------------------- HTML extraction

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

export function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole
    }
    return ENTITIES[code.toLowerCase()] ?? whole
  })
}

const clean = (html) => decodeEntities(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()

function stripNoise(html) {
  return html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ')
}

function allTags(html, tag) {
  const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi')
  return [...html.matchAll(re)].map((m) => clean(m[1])).filter(Boolean)
}

/**
 * Phone-like strings as printed: 10+ digit numbers (mobile, landline with STD
 * code, 1800 toll-free, +91) and 3-5 digit short codes only when a call word
 * sits just before them. Deduplicated; never reformatted.
 */
export function extractPhones(text) {
  const found = new Set()
  for (const m of text.matchAll(/(?<![\d])\+?\d[\d -]{7,16}\d(?![\d])/g)) {
    const digits = m[0].replace(/\D/g, '')
    if (digits.length >= 10 && digits.length <= 13) found.add(m[0].trim())
  }
  // Short code must not be the start of a longer spaced/dashed number.
  const shortRe = /\b(?:helpline|call|dial|toll[- ]?free|phone|number)\b\D{0,20}?(\d{3,5})\b(?![ -]?\d)/gi
  for (const m of text.matchAll(shortRe)) found.add(m[1])
  return [...found]
}

/** Sentences (or list items) that contain a keyword, trimmed to 300 chars. */
export function keywordSnippets(blocks, keywords = KEYWORDS) {
  const out = []
  for (const block of blocks) {
    // Split only before a capital or Indic letter, so "Rs. 50" stays whole.
    for (const sentence of block.split(/(?<=[.!?])\s+(?=[A-Zऀ-ॿ஀-௿])/)) {
      const lower = sentence.toLowerCase()
      const hits = keywords.filter((k) => lower.includes(k))
      if (hits.length) out.push({ keywords: hits, text: sentence.slice(0, 300) })
    }
  }
  return out
}

/** Raw evidence from one HTML page. `baseUrl` resolves relative links. */
export function extractPage(html, baseUrl) {
  const body = stripNoise(html)
  const title = allTags(body, 'title')[0] ?? ''
  const headings = ['h1', 'h2', 'h3', 'h4'].flatMap((tag) => allTags(body, tag).map((text) => ({ level: tag, text })))
  const listItems = allTags(body, 'li')
  const paragraphs = [...allTags(body, 'p'), ...allTags(body, 'td')]
  const links = []
  const seen = new Set()
  for (const m of body.matchAll(/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let href
    try {
      href = new URL(decodeEntities(m[1]), baseUrl).href
    } catch {
      continue
    }
    if (!/^https?:|^mailto:|^tel:/.test(href) || seen.has(href)) continue
    seen.add(href)
    links.push({ text: clean(m[2]), href })
  }
  const fullText = clean(body)
  return {
    title,
    headings,
    listItems,
    links,
    phones: extractPhones(fullText),
    emails: [...new Set(fullText.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) ?? [])],
    snippets: keywordSnippets([...listItems, ...paragraphs]),
  }
}

/** Draft record: evidence only, nothing promoted to route fields. */
export function buildDraft(url, evidence, retrievedAt = new Date().toISOString().slice(0, 10)) {
  return {
    draft: true,
    source: { url, retrievedAt, verified: false, notes: 'Machine-extracted evidence. A human must write the route.' },
    evidence,
  }
}

export function reviewChecklist(draft) {
  const e = draft.evidence
  return [
    `Review ${draft.source.url} (retrieved ${draft.source.retrievedAt})`,
    `[ ] Open the page yourself; confirm it is the official page of record (.gov.in / .nic.in / department domain).`,
    `[ ] Phones found (${e.phones.length}): ${e.phones.join(', ') || 'none'}; copy only those the page labels for complaints.`,
    `[ ] Emails found (${e.emails.length}): ${e.emails.join(', ') || 'none'}.`,
    `[ ] ${e.snippets.length} keyword snippets: write documents/requiredDetails only from text the page states; else leave [] with a note.`,
    `[ ] Paraphrase briefly; do not copy long passages. Keep the URL as citation.`,
    `[ ] Draft Tamil and Hindi text; keep translationReviewed: false until a speaker checks it.`,
    `[ ] Save the route in complaints/tn/<id>.json with verified: false; run npx vitest run.`,
  ].join('\n')
}
