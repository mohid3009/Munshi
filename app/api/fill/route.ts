// POST /api/fill — the safety core's route (PRD 9.5, 9.6, FR-16..FR-22).
// Pipeline in 9.6 order: Zod-validate the AI output (retry once), heard check,
// number normalise + length, merge, nextAsk, say from templates.
// Stateless: no bodies logged, nothing stored.
import { completeJson } from '../../../lib/ai/providers'
import {
  FILL_MAX_TOKENS,
  describeRetryUser,
  fillSystem,
} from '../../../lib/ai/prompts'
import { canonicalChoice, fieldLabel, formFields, getForm } from '../../../lib/ai/forms'
import {
  FillPayloadSchema,
  FillRequestSchema,
  FillResponseSchema,
  type FillPayload,
} from '../../../lib/ai/schemas'
import { checkDescription } from '../../../lib/ai/describe'
import { heardInInput, normaliseText } from '../../../lib/checks/heard'
import { mergeValue, type FieldValue } from '../../../lib/checks/merge'
import { toDigits } from '../../../lib/checks/numbers'
import { check as lengthCheck } from '../../../lib/checks/lengths'
import {
  corrected,
  heardRepeat,
  lengthError,
  resolve,
  spacedDigits,
} from '../../../lib/readback/templates'
import { getStrings } from '../../../lib/i18n'
import { jsonError, llmErrorResponse } from '../../../lib/http/api'
import { clientIp, rateLimit } from '../../../lib/http/rateLimit'
import fixture from '../../../fixtures/sample-ram-dei.json'
import { z } from 'zod'

const FIXTURE = fixture as {
  entries: Array<{ kind: 'suggest' | 'fill'; match: string; response: unknown }>
}

function makeRequestId(): string {
  return `r_${crypto.randomUUID().slice(0, 8)}`
}

function findFixture(kind: 'suggest' | 'fill', text: string): unknown | undefined {
  const wanted = normaliseText(text)
  const entry = FIXTURE.entries.find(
    (candidate) => candidate.kind === kind && wanted.includes(normaliseText(candidate.match)),
  )
  return entry?.response
}

async function completeValidated(
  system: string,
  user: string,
  jsonSchema: unknown,
): Promise<FillPayload | null> {
  const params = {
    system,
    user,
    schemaName: 'munshi_fill',
    jsonSchema,
    maxOutputTokens: FILL_MAX_TOKENS,
  }
  // ER-12: one automatic retry when the output fails the schema.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const raw = await completeJson(params)
    const parsed = FillPayloadSchema.safeParse(raw)
    if (parsed.success) return parsed.data
  }
  return null
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return jsonError('bad_request', 400)
  }
  const parsed = FillRequestSchema.safeParse(body)
  if (!parsed.success) return jsonError('bad_request', 400)
  const { text, formId, values, demo } = parsed.data
  const uiLang = parsed.data.uiLang ?? 'hi'
  const formLang = parsed.data.formLang ?? 'hi'

  const form = getForm(formId)
  if (!form) return jsonError('unknown_form', 400)

  const limit = rateLimit(clientIp(request))
  if (!limit.ok) return jsonError('rate_limited', 429, { retryAfter: limit.retryAfter })

  const requestId = makeRequestId()

  let payload: FillPayload | null
  if (demo === true) {
    const validated = FillPayloadSchema.safeParse(findFixture('fill', text))
    if (!validated.success) return jsonError('no_fixture', 404)
    payload = validated.data
  } else {
    try {
      payload = await completeValidated(
        fillSystem(form, formLang),
        text,
        z.toJSONSchema(FillPayloadSchema),
      )
    } catch (error) {
      return llmErrorResponse(error)
    }
  }
  if (payload === null) return jsonError('invalid_output', 502)

  const fields = formFields(form)
  const fieldMap = new Map(fields.map((field) => [field.key, field] as const))

  // Current values arrive from the client; the server owns every merge (9.6 step 4).
  const merged: Record<string, FieldValue> = {}
  for (const [key, value] of Object.entries(values)) merged[key] = { ...value }

  const warnings: string[] = []
  const changedKeys: string[] = []
  const lengthErrors = new Map<string, { got: number; want: number }>()

  // Facts for the description check (FR-26): the labels and values so far.
  const factsOf = (): string[] =>
    Object.entries(merged).map(([key, value]) => {
      const field = fieldMap.get(key)
      return `${field ? fieldLabel(field, formLang) : key}: ${value.value}`
    })

  for (const field of fields) {
    const raw = payload.values[field.key]
    if (!raw) continue
    let value = raw.value.trim()
    let status = raw.status
    const heard = raw.heard?.trim()
    if (status === 'missing' || value === '') continue // nothing stated; no change

    if (field.type === 'longtext') {
      const maxLength = field.maxLength ?? 1000
      if (value.length > maxLength) {
        value = value.slice(0, maxLength)
        status = 'unsure'
      }
      const first = checkDescription(value, factsOf())
      if (!first.ok) {
        // FR-26: one regeneration, then a visible warning — never silent.
        try {
          const retry = await completeValidated(
            fillSystem(form, formLang),
            describeRetryUser(first.badNumbers, factsOf(), maxLength),
            z.toJSONSchema(FillPayloadSchema),
          )
          const retryValue = retry?.values[field.key]?.value.trim()
          const retryOk =
            retryValue !== undefined && retryValue !== '' && checkDescription(retryValue, factsOf()).ok
          if (retryOk) {
            value = retryValue as string
          } else {
            status = 'unsure'
            warnings.push(`description_check:${field.key}:${first.badNumbers.join(',')}`)
          }
        } catch {
          status = 'unsure'
          warnings.push(`description_check:${field.key}:${first.badNumbers.join(',')}`)
        }
      }
    } else {
      // FR-17: a value whose source words were not said can never be verified.
      if (!heard || !heardInInput(heard, text)) status = 'unsure'

      if (field.type === 'digits') {
        const digits = toDigits(value)
        if (digits === null) {
          status = 'unsure'
        } else {
          value = digits
          const counted = lengthCheck(digits, field)
          if (!counted.ok && counted.want !== null) {
            status = 'unsure'
            lengthErrors.set(field.key, { got: counted.got, want: counted.want })
            warnings.push(`length:${field.key}:${counted.got}/${counted.want}`)
          }
        }
      }

      if (field.type === 'choice') {
        const canonical = canonicalChoice(field, value, formLang)
        if (canonical === null) status = 'unsure'
        else value = canonical
      }
    }

    const previous = merged[field.key]
    const next = mergeValue(previous, { value, status, heard })
    if (next.value !== previous?.value || next.status !== previous?.status) {
      changedKeys.push(field.key)
    }
    merged[field.key] = next
  }

  // 9.6 step 5: first required field in form order that is missing or unsure.
  const nextAskField = fields.find(
    (field) => field.required && (merged[field.key] === undefined || merged[field.key].status !== 'ok'),
  )
  const nextAsk = nextAskField?.key ?? null

  // 9.6 step 6: say is built in code from templates, never by the model.
  const readback = getStrings(uiLang).readback
  let say: string
  if (changedKeys.length === 0) {
    // ER-6: nothing usable was extracted — repeat what was heard, guess nothing.
    say = heardRepeat(readback.heardRepeat, text)
  } else {
    const parts = changedKeys.map((key) => {
      const field = fieldMap.get(key)
      const value = merged[key]
      const label = field ? fieldLabel(field, formLang) : key
      const counted = lengthErrors.get(key)
      if (counted) return lengthError(readback.lengthError, label, counted.got, counted.want)
      if (value.previous !== undefined) return corrected(readback.corrected, label, value.value)
      return `${resolve(readback.filledOne, { label, value: spacedDigits(value.value) })} ${readback.confirm}`
    })
    say = parts.join(' ')
    if (nextAskField) {
      say += ` ${resolve(readback.askMissing, { label: fieldLabel(nextAskField, formLang) })}`
    } else {
      say += ` ${readback.printReady}`
    }
  }

  return Response.json(
    FillResponseSchema.parse({
      requestId,
      values: merged,
      nextAsk,
      say,
      ...(warnings.length > 0 ? { warnings } : {}),
    }),
  )
}
