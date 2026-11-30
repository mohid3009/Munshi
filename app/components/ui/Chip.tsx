'use client'

import { CheckCircle, Circle, Question, XCircle } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { cn } from './cn'

export type ChipStatus = 'ok' | 'unsure' | 'missing' | 'neutral' | 'accent'

interface StatusStyle {
  icon: Icon
  tone: string
}

const STATUS: Record<ChipStatus, StatusStyle> = {
  ok: { icon: CheckCircle, tone: 'border-ok bg-ok-soft text-ok' },
  unsure: { icon: Question, tone: 'border-unsure bg-unsure-soft text-unsure' },
  missing: { icon: XCircle, tone: 'border-missing bg-missing-soft text-missing' },
  neutral: { icon: Circle, tone: 'border-sand-300 bg-sand-200 text-charcoal-600' },
  // Tertiary accent: informational tags (Sample), never a status.
  accent: { icon: Circle, tone: 'border-tertiary bg-tertiary-soft text-tertiary-strong' },
}

export interface ChipProps {
  status: ChipStatus
  /** Text is required: status is never colour alone. */
  children: React.ReactNode
  className?: string
}

export function Chip({ status, children, className }: ChipProps) {
  const { icon: StatusIcon, tone } = STATUS[status]

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-label font-semibold',
        tone,
        className,
      )}
    >
      <StatusIcon size={16} weight="regular" aria-hidden="true" />
      {children}
    </span>
  )
}
