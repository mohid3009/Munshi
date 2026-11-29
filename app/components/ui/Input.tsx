'use client'

import { forwardRef, useId } from 'react'
import { cn } from './cn'

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id'> {
  /** Visible label. Required: no unlabelled fields anywhere in Munshi. */
  label: string
  /** Optional id; generated when omitted. */
  id?: string
  /** Helper line under the field (format hints, not errors). */
  hint?: string
  /** Inline error. Sets aria-invalid and role="alert". */
  error?: string
  /** Wrapper class, not the input class. */
  className?: string
  /** Applies to the input element itself. */
  inputClassName?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, id, hint, error, className, inputClassName, required, ...rest },
  ref,
) {
  const reactId = useId()
  const fieldId = id ?? `field-${reactId.replace(/[:]/g, '')}`
  const hintId = hint ? `${fieldId}-hint` : undefined
  const errorId = error ? `${fieldId}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('flex w-full flex-col gap-2', className)}>
      <label htmlFor={fieldId} className="text-label font-semibold">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-missing">
            {' *'}
          </span>
        ) : null}
      </label>
      <input
        ref={ref}
        id={fieldId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'focus-ring min-h-12 w-full rounded-lg border border-stone-500 bg-paper px-4 py-2 text-base text-charcoal-900 transition-colors duration-200 ease-munshi placeholder:text-charcoal-600 hover:border-charcoal-600 focus:border-brand aria-invalid:border-missing',
          inputClassName,
        )}
        {...rest}
      />
      {hint ? (
        <p id={hintId} className="text-label text-charcoal-600">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-label font-medium text-missing">
          {error}
        </p>
      ) : null}
    </div>
  )
})
