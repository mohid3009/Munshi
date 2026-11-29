'use client'

import { forwardRef } from 'react'
import { CircleNotch } from '@phosphor-icons/react'
import { cn } from './cn'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost'

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary = one per screen; secondary = alternate action; ghost = low emphasis. */
  variant?: ButtonVariant
  /** Fill the container width (mobile bottom bar). */
  block?: boolean
  /** Keeps the label visible, disables input, announces busy state. */
  loading?: boolean
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'border border-brand bg-brand text-on-brand hover:border-brand-hover hover:bg-brand-hover',
  secondary:
    'border border-stone-500 bg-transparent text-charcoal-900 hover:border-charcoal-600 hover:bg-sand-200',
  ghost:
    'border border-transparent bg-transparent text-charcoal-900 hover:bg-sand-200',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = 'primary',
      block = false,
      loading = false,
      disabled,
      type = 'button',
      className,
      children,
      ...rest
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled === true || loading}
        aria-busy={loading || undefined}
        className={cn(
          'focus-ring inline-flex min-h-12 select-none items-center justify-center gap-2 rounded-lg px-6 text-base font-semibold transition-[transform,background-color,border-color,color] duration-200 ease-munshi active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60',
          VARIANTS[variant],
          block && 'w-full',
          className,
        )}
        {...rest}
      >
        {loading ? (
          <CircleNotch
            size={20}
            weight="regular"
            className="animate-spin"
            aria-hidden="true"
          />
        ) : null}
        {children}
      </button>
    )
  },
)
