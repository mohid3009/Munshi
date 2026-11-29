// Zod contracts for the AI routes (PRD 9.5 API contracts, ER-12).
// Pure TypeScript: no React, no Node APIs. Zod v4.
import { z } from 'zod'

export const UiLangSchema = z.enum(['hi', 'en', 'ur'])
export type UiLang = z.infer<typeof UiLangSchema>

export const FieldStatusSchema = z.enum(['ok', 'unsure', 'missing'])
export type FieldStatus = z.infer<typeof FieldStatusSchema>

/**
 * A field value as it crosses the API boundary. Invariant: the value is empty
 * exactly when the status is missing — anything else means the model tried to
 * attach a value to "I did not hear this" (or vice versa) and the response is
 * invalid and retried (ER-12).
 */
export const FieldValueSchema = z
  .object({
    value: z.string(),
    status: FieldStatusSchema,
    heard: z.string().optional(),
    previous: z.string().optional(),
  })
  .refine(
    (field) => (field.status === 'missing' ? field.value === '' : field.value.length > 0),
    { message: 'value must be empty exactly when status is missing' },
  )
export type ApiFieldValue = z.infer<typeof FieldValueSchema>

// ---------------------------------------------------------------------------
// POST /api/suggest
// ---------------------------------------------------------------------------

export const SuggestionSchema = z.object({
  formId: z.string().min(1),
  reason: z.string(),
  confidence: z.number().min(0).max(1),
})
export type Suggestion = z.infer<typeof SuggestionSchema>

export const SuggestRequestSchema = z.object({
  // PRD security: input length capped at 4,000 characters.
  text: z.string().min(1).max(4000),
  uiLang: UiLangSchema,
})
export type SuggestRequest = z.infer<typeof SuggestRequestSchema>

export const SuggestResponseSchema = z.object({
  requestId: z.string().min(1),
  // Top 3 with a reason and a 0–1 confidence (FR-12).
  suggestions: z.array(SuggestionSchema).min(1).max(3),
  // What Munshi understood; the model answers "unknown" when unsure (PRD 9.7).
  understood: z.string().min(1),
})
export type SuggestResponse = z.infer<typeof SuggestResponseSchema>

// ---------------------------------------------------------------------------
// POST /api/fill
// ---------------------------------------------------------------------------

export const FillRequestSchema = z.object({
  text: z.string().min(1).max(4000),
  formId: z.string().min(1),
  // Current values, sent back so the server can merge (9.6 step 4, FR-15).
  values: z.record(z.string(), FieldValueSchema),
})
export type FillRequest = z.infer<typeof FillRequestSchema>

export const FillResponseSchema = z.object({
  requestId: z.string().min(1),
  // For the chosen form's fields only (FR-16).
  values: z.record(z.string(), FieldValueSchema),
  // First required field in form order that is missing or unsure (9.6 step 5).
  nextAsk: z.string().nullable(),
  // Built in code from templates, never written freely by the AI (9.5).
  say: z.string().min(1),
})
export type FillResponse = z.infer<typeof FillResponseSchema>
