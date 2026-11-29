// Merge rules for field values (PRD FR-19, ER-4, 9.6 step 4).
// Pure TypeScript: no React, no Node APIs.

export type FieldStatus = 'ok' | 'unsure' | 'missing'

export interface FieldValue {
  value: string
  status: FieldStatus
  /** The exact source words the value came from (invented-fact traceability, FR-17). */
  heard?: string
  /** The value this one replaced (ER-4: newest wins, previous kept). */
  previous?: string
}

function isEmptyValue(value: string): boolean {
  return value.trim() === ''
}

/**
 * Merge a newer value into the current one:
 * - newest value wins;
 * - replacing an 'ok' value marks the result 'unsure' and keeps the old value
 *   in `previous` (FR-19);
 * - a 'missing' value is overwritten silently (no `previous`);
 * - an empty next value keeps the previous value untouched;
 * - the same value re-stated keeps the previous status (no unsure loop when a
 *   retry returns the identical extraction);
 * - a non-empty value claiming 'missing' status is coerced to 'unsure' —
 *   a value that exists is never trusted silently.
 */
export function mergeValue(
  prev: FieldValue | undefined,
  next: Omit<FieldValue, 'previous'>,
): FieldValue {
  if (isEmptyValue(next.value)) {
    return prev ? { ...prev } : { value: '', status: 'missing' }
  }

  const status: FieldStatus = next.status === 'missing' ? 'unsure' : next.status

  if (!prev) {
    return { value: next.value, status, heard: next.heard }
  }

  if (next.value === prev.value) {
    return { ...prev }
  }

  if (prev.status === 'missing') {
    // Silent overwrite: no previous to keep.
    return { value: next.value, status, heard: next.heard }
  }

  if (prev.status === 'ok') {
    // FR-19: replacing an ok value always demotes to unsure until confirmed.
    return { value: next.value, status: 'unsure', heard: next.heard, previous: prev.value }
  }

  // prev was unsure: newest wins, keep the unsure value as previous (ER-4).
  return { value: next.value, status, heard: next.heard, previous: prev.value }
}
