// Complaint routes: where a citizen takes a problem, what to bring, what
// happens next. Data lives in /complaints/<state>/*.json (ADR-004 style:
// every entry records its source and starts unverified).
import { z } from 'zod'

export const Trilingual = z.object({
  en: z.string().min(1),
  ta: z.string().min(1),
  hi: z.string().min(1),
})
export type Trilingual = z.infer<typeof Trilingual>

export const COMPLAINT_CATEGORIES = [
  'ration',
  'electricity',
  'water',
  'police',
  'revenue-land',
  'certificates',
  'pension',
  'consumer',
  'municipal',
  'general-grievance',
] as const
export const ComplaintCategory = z.enum(COMPLAINT_CATEGORIES)
export type ComplaintCategory = z.infer<typeof ComplaintCategory>

const httpsUrl = z.string().regex(/^https:\/\/[^\s]+$/, 'must be an https URL')

// A phone stays as printed on the source page (spaces, dashes, leading +).
const phone = z.string().regex(/^\+?[0-9][0-9 -]{1,18}[0-9]$/, 'phone as printed, digits/spaces/dashes')

export const Channel = z
  .object({
    type: z.enum(['online', 'app', 'helpline', 'whatsapp', 'email', 'office', 'post']),
    label: Trilingual,
    url: httpsUrl.optional(),
    phone: phone.optional(),
    email: z.string().email().optional(),
    hours: z.string().min(1).optional(),
  })
  // Only office visits may omit a contact point; the label says which office.
  .refine((c) => c.type === 'office' || c.url || c.phone || c.email, {
    message: 'a non-office channel needs a url, phone or email from the source',
  })
export type Channel = z.infer<typeof Channel>

export const RequiredDetail = z.object({
  key: z.string().regex(/^[a-z][a-z0-9_]*$/),
  label: Trilingual,
  hint: Trilingual.optional(),
})

export const DocumentItem = z.object({
  label: Trilingual,
  required: z.boolean(),
  hint: Trilingual.optional(),
})

export const Step = z.object({
  order: z.number().int().positive(),
  title: Trilingual,
  detail: Trilingual,
  where: Trilingual.optional(),
  channel: Channel.shape.type.optional(),
})

export const Escalation = z.object({
  level: z.number().int().positive(),
  title: Trilingual,
  detail: Trilingual,
  url: httpsUrl.optional(),
})

export const RouteSource = z.object({
  url: httpsUrl,
  retrievedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  verified: z.boolean(),
  notes: z.string().min(1),
})

export const ComplaintRoute = z
  .object({
    id: z.string().regex(/^[a-z0-9_]+$/),
    state: z.string().regex(/^[a-z]{2}$/), // 'tn'; 'in' for central routes usable from TN
    category: ComplaintCategory,
    titles: Trilingual,
    summary: Trilingual,
    keywords: z.array(z.string().min(1)).min(1),
    authority: z.object({
      name: Trilingual,
      level: z.enum(['village', 'taluk', 'district', 'state', 'central']),
    }),
    channels: z.array(Channel).min(1),
    requiredDetails: z.array(RequiredDetail),
    documents: z.array(DocumentItem),
    steps: z.array(Step).min(1),
    expectedTimeline: z.object({ text: Trilingual, days: z.number().int().positive().optional() }).optional(),
    escalation: z.array(Escalation),
    statusTracking: z.object({ url: httpsUrl.optional(), how: Trilingual }),
    formIds: z.array(z.string().regex(/^[a-z0-9_]+$/)),
    translationReviewed: z.boolean(),
    source: RouteSource,
  })
  .refine((r) => r.steps.every((s, i) => s.order === i + 1), {
    message: 'steps must be numbered 1..n in order',
  })
  .refine((r) => r.escalation.every((e, i) => e.level === i + 1), {
    message: 'escalation levels must be numbered 1..n in order',
  })
export type ComplaintRoute = z.infer<typeof ComplaintRoute>
