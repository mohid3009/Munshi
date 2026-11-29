// Read-back sentence builders (PRD 9.6 step 6, journey section 6).
// Pure template resolution: every template string is passed in by the caller
// (a later WP wires locale files), so this module holds no locale data.
// Pure TypeScript: no React, no Node APIs.

export type ReadbackParams = Record<string, string | number>

/** Replace {placeholders} in a template. Unknown placeholders are left as-is. */
export function resolve(template: string, params: ReadbackParams): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match,
  )
}

/**
 * Space out digits so speech synthesis reads a number digit by digit (FR-21,
 * ADR-003: numbers are always built in code, never by the model).
 */
export function spacedDigits(value: string): string {
  return /^[0-9]+$/.test(value) ? Array.from(value).join(' ') : value
}

/** "{label} {value} लिखा। सही है?" — numbers are read digit by digit. */
export function confirmValue(template: string, label: string, value: string): string {
  return resolve(template, { label, value: spacedDigits(value) })
}

/** "{label} {value} किया। सही है?" — the PRD 9.5 say example. */
export function corrected(template: string, label: string, value: string): string {
  return resolve(template, { label, value: spacedDigits(value) })
}

/** "{label} बताइए।" — asks for the next missing required field (FR-20). */
export function askMissing(template: string, label: string): string {
  return resolve(template, { label })
}

/** ER-5: "{label} में {got} अंक आए, {want} चाहिए। दोबारा बताइए।" */
export function lengthError(template: string, label: string, got: number, want: number): string {
  return resolve(template, { label, got, want })
}

/** ER-6: "मैंने इतना सुना: {text}। कृपया दोबारा बोलिए।" */
export function heardRepeat(template: string, text: string): string {
  return resolve(template, { text })
}

/** FR-30: "एक चीज़ बाकी: {label}। फिर भी प्रिंट करें?" */
export function printConfirm(template: string, label: string): string {
  return resolve(template, { label })
}

/** "फ़ॉर्म तैयार है।" */
export function printReady(template: string): string {
  return resolve(template, {})
}

/** ER-4: "पहले '{prev}' कहा था, अब '{now}'। कौन सा सही है?" */
export function contradiction(template: string, prev: string, now: string): string {
  return resolve(template, { prev, now })
}
