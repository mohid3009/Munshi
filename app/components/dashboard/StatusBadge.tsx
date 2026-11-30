'use client'

import { ArrowLineUp, Archive, CheckCircle, HourglassMedium, PaperPlaneTilt, PencilSimple } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import type { ComplaintStatus } from '@/lib/complaints'
import type { StringKey } from '@/lib/i18n'
import { cn } from '../ui/cn'

const STYLE: Record<ComplaintStatus, { icon: Icon; tone: string; key: StringKey }> = {
  draft: { icon: PencilSimple, tone: 'border-sand-300 bg-sand-200 text-charcoal-600', key: 'dashboard.statusDraft' },
  filed: { icon: PaperPlaneTilt, tone: 'border-brand text-brand', key: 'dashboard.statusFiled' },
  in_progress: { icon: HourglassMedium, tone: 'border-tertiary bg-tertiary-soft text-tertiary-strong', key: 'dashboard.statusInProgress' },
  resolved: { icon: CheckCircle, tone: 'border-ok bg-ok-soft text-ok', key: 'dashboard.statusResolved' },
  escalated: { icon: ArrowLineUp, tone: 'border-unsure bg-unsure-soft text-unsure', key: 'dashboard.statusEscalated' },
  closed: { icon: Archive, tone: 'border-sand-300 bg-sand-200 text-charcoal-600', key: 'dashboard.statusClosed' },
}

export function statusKey(status: ComplaintStatus): StringKey {
  return STYLE[status].key
}

/** Icon plus word, never colour alone. The key makes it settle in when the status changes. */
export function StatusBadge({ status, className }: { status: ComplaintStatus; className?: string }) {
  const { t } = useApp()
  const { icon: StatusIcon, tone, key } = STYLE[status]
  return (
    <span
      key={status}
      className={cn('animate-settle inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-label font-semibold', tone, className)}
    >
      <StatusIcon size={16} weight="regular" aria-hidden="true" />
      {t(key)}
    </span>
  )
}
