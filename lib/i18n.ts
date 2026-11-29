// UI locale plumbing (PRD FR-1 to FR-3, FR-6; ADR-004 for form data).
// Pure TypeScript: no React, no Node APIs, no locale data of its own.
// Strings live in locales/{hi,en,ur,ta}.json and share one key tree.

import en from '../locales/en.json'
import hi from '../locales/hi.json'
import ta from '../locales/ta.json'
import ur from '../locales/ur.json'

export type Locales = 'hi' | 'en' | 'ur' | 'ta'

export type Direction = 'ltr' | 'rtl'

export interface UILang {
  code: Locales
  /** The language's own name, shown in the picker (FR-1). */
  native: string
  dir: Direction
}

/** Picker order: Hindi first, English, then Urdu and Tamil (FR-1). */
export const UI_LANGS: readonly UILang[] = [
  { code: 'hi', native: 'हिन्दी', dir: 'ltr' },
  { code: 'en', native: 'English', dir: 'ltr' },
  { code: 'ur', native: 'اردو', dir: 'rtl' },
  { code: 'ta', native: 'தமிழ்', dir: 'ltr' },
] as const

/** Shape of a locale file. English is the source of truth (FR-3). */
export type UIStrings = typeof en

/** Dotted leaf keys, e.g. "form.showOriginal". */
type LeafPaths<T, Prefix extends string = ''> = T extends string
  ? Prefix
  : {
      [K in keyof T & string]: LeafPaths<T[K], Prefix extends '' ? K : `${Prefix}.${K}`>
    }[keyof T & string]

export type StringKey = LeafPaths<UIStrings>

const STRINGS: Record<Locales, UIStrings> = { hi, en, ur, ta }

/** Strings for a UI language; unknown codes fall back to English. */
export function getStrings(lang: Locales): UIStrings {
  return STRINGS[lang] ?? STRINGS.en
}

/** Walk a dotted key. Unknown keys return the key itself, never throw. */
function lookup(strings: UIStrings, key: string): string {
  let node: unknown = strings
  for (const part of key.split('.')) {
    if (node === null || typeof node !== 'object') return key
    node = (node as Record<string, unknown>)[part]
  }
  return typeof node === 'string' ? node : key
}

/**
 * Resolve a string by dotted key, replacing {placeholders} with params.
 * Unknown placeholders are left untouched (same rule as the read-back
 * templates, so a missing value shows up instead of silently vanishing).
 */
export function t(
  strings: UIStrings,
  key: StringKey,
  params: Record<string, string | number> = {},
): string {
  return lookup(strings, key).replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match,
  )
}
