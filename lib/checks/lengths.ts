// Digit-length checks for digits fields (PRD FR-18, ER-5).
// Pure TypeScript: no React, no Node APIs.

export interface LengthFieldDef {
  type: string
  length?: number
}

export interface LengthCheck {
  ok: boolean
  /** How many characters the value has (the "got" in ER-5). */
  got: number
  /** The exact length wanted, or null when the field has no fixed length. */
  want: number | null
}

/**
 * The exact digit count a digits field wants (mobile 10, Aadhaar 12, …), or
 * null when the field has no fixed length. Non-digits field types have no
 * expected length: a `length` on `longtext` is a character *limit*, not a
 * count to match exactly.
 */
export function expectedLength(fieldType: string, fieldDef: LengthFieldDef): number | null {
  if (fieldType === 'digits' && typeof fieldDef.length === 'number') {
    return fieldDef.length
  }
  return null
}

/**
 * Check a normalised (toDigits output) value against a field definition.
 * For a digits field the value must be non-empty ASCII digits and, when the
 * field declares a length, exactly that many characters — the counts feed the
 * ER-5 message ("मोबाइल में 9 अंक आए, 10 चाहिए").
 */
export function check(value: string, field: LengthFieldDef): LengthCheck {
  const got = value.length
  if (field.type !== 'digits') {
    return { ok: true, got, want: null }
  }
  const want = expectedLength(field.type, field)
  const isDigits = /^[0-9]+$/.test(value)
  return { ok: isDigits && (want === null || got === want), got, want }
}
