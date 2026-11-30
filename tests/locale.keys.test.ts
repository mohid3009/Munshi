import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import en from '../locales/en.json'
import hi from '../locales/hi.json'
import ta from '../locales/ta.json'

// Guard: a key that is used in code but missing from a locale renders as a raw token
// ("landing.hero.micLabel") on screen. Scan the source for t('...') string literals and
// make sure every one resolves in all three languages, and that keys whose English text
// has a {placeholder} are always called with parameters.

const ROOT = path.resolve(__dirname, '..')

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.next') continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else if (/\.(ts|tsx)$/.test(entry.name) && !/topoPaths/.test(entry.name)) out.push(full)
  }
  return out
}

function lookup(tree: unknown, key: string): string | undefined {
  let node: unknown = tree
  for (const part of key.split('.')) {
    if (node === null || typeof node !== 'object') return undefined
    node = (node as Record<string, unknown>)[part]
  }
  return typeof node === 'string' ? node : undefined
}

const files = [...walk(path.join(ROOT, 'app')), ...walk(path.join(ROOT, 'lib'))]
// t('a.b') or t("a.b"), optionally followed by a comma (parameters).
const CALL = /(?<![\w.$])t\(\s*(['"])([a-z][A-Za-z0-9]*(?:\.[A-Za-z0-9]+)+)\1(\s*,)?/g

const calls: Array<{ file: string; key: string; hasParams: boolean }> = []
for (const file of files) {
  const text = fs.readFileSync(file, 'utf8')
  for (const m of text.matchAll(CALL)) {
    calls.push({ file: path.relative(ROOT, file), key: m[2], hasParams: Boolean(m[3]) })
  }
}

describe('locale key usage', () => {
  it('finds the t() calls it is meant to guard', () => {
    expect(calls.length).toBeGreaterThan(100)
  })

  it('has every literal key in en, hi and ta', () => {
    const missing: string[] = []
    for (const { file, key } of calls) {
      for (const [lang, tree] of Object.entries({ en, hi, ta })) {
        if (lookup(tree, key) === undefined) missing.push(`${lang}:${key} (${file})`)
      }
    }
    expect(missing).toEqual([])
  })

  it('passes parameters to every key that has a {placeholder}', () => {
    const bad: string[] = []
    for (const { file, key, hasParams } of calls) {
      const text = lookup(en, key)
      if (text && /\{\w+\}/.test(text) && !hasParams) bad.push(`${key} (${file})`)
    }
    expect(bad).toEqual([])
  })
})
