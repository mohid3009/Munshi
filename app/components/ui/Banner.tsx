'use client'

import { CheckCircle, Info, WarningCircle, WifiSlash } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { cn } from './cn'

export type BannerTone = 'info' | 'success' | 'error' | 'offline'

interface ToneStyle {
  icon: Icon
  surface: string
  iconTone: string
}

const TONES: Record<BannerTone, ToneStyle> = {
  info: {
    icon: Info,
    surface: 'border-sand-300 bg-sand-100',
    iconTone: 'text-charcoal-600',
  },
  success: {
    icon: CheckCircle,
    surface: 'border-ok bg-ok-soft',
    iconTone: 'text-ok',
  },
  error: {
    icon: WarningCircle,
    surface: 'border-missing bg-missing-soft',
    iconTone: 'text-missing',
  },
  offline: {
    icon: WifiSlash,
    surface: 'border-unsure bg-unsure-soft',
    iconTone: 'text-unsure',
  },
}

export interface BannerProps {
  tone?: BannerTone
  /** Short heading; keep it factual and free of exclamation marks. */
  title?: string
  children?: React.ReactNode
  /** Optional trailing action, e.g. a retry Button. */
  action?: React.ReactNode
  className?: string
}

export function Banner({
  tone = 'info',
  title,
  children,
  action,
  className,
}: BannerProps) {
  const { icon: ToneIcon, surface, iconTone } = TONES[tone]
  const isError = tone === 'error'

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className={cn(
        'animate-msg-in flex flex-wrap items-start gap-3 rounded-xl border p-4 text-charcoal-900',
        surface,
        className,
      )}
    >
      <ToneIcon
        size={20}
        weight="regular"
        aria-hidden="true"
        className={cn('mt-0.5 shrink-0', iconTone)}
      />
      <div className="min-w-0 flex-1 basis-48 space-y-1">
        {title ? <p className="text-body font-semibold">{title}</p> : null}
        {children ? <div className="text-body">{children}</div> : null}
      </div>
      {action ? <div className="shrink-0 max-sm:w-full max-sm:[&>button]:w-full">{action}</div> : null}
    </div>
  )
}
