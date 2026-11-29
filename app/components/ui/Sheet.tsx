'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from '@phosphor-icons/react'
import { cn } from './cn'

const FOCUSABLE = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'object',
  'embed',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

export interface SheetProps {
  open: boolean
  onClose: () => void
  /** Dialog title. Required: the sheet is always named. */
  title: string
  description?: string
  /** Accessible name for the close button. Omit to hide the button. */
  closeLabel?: string
  /** 'end' (default) is the trailing edge in both LTR and RTL. */
  side?: 'start' | 'end'
  children: ReactNode
  footer?: ReactNode
  className?: string
}

/**
 * Bottom sheet under 768 px, side panel at 768 px and above.
 * Traps focus, closes on Escape and backdrop click, restores focus on exit.
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  closeLabel,
  side = 'end',
  children,
  footer,
  className,
}: SheetProps) {
  const [mounted, setMounted] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  const titleId = useId()
  const descriptionId = useId()

  onCloseRef.current = onClose

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!open) return

    const panel = panelRef.current
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'
    panel?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }

      if (event.key !== 'Tab' || !panel) return

      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter(
        (element) =>
          element.tabIndex !== -1 && element.getClientRects().length > 0,
      )

      if (focusable.length === 0) {
        event.preventDefault()
        panel.focus()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement

      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus()
    }
  }, [open, mounted])

  if (!mounted || !open) return null

  return createPortal(
    <div className="fixed inset-0 z-50">
      <div
        aria-hidden="true"
        onClick={() => onCloseRef.current()}
        className="animate-fade-in absolute inset-0 bg-scrim"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          'animate-sheet-in absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-2xl border border-sand-300 bg-sand-50 text-charcoal-900 focus:outline-none',
          'md:inset-y-4 md:max-h-[calc(100dvh-2rem)] md:w-[30rem] md:rounded-2xl',
          side === 'start' ? 'md:start-4' : 'md:end-4',
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6">
          <div className="min-w-0 space-y-1">
            <h2 id={titleId} className="text-h3 font-semibold">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="text-label text-charcoal-600">
                {description}
              </p>
            ) : null}
          </div>
          {closeLabel ? (
            <button
              type="button"
              onClick={() => onCloseRef.current()}
              aria-label={closeLabel}
              className="focus-ring -me-2 -mt-1 inline-flex size-12 shrink-0 items-center justify-center rounded-lg text-charcoal-900 transition-colors duration-300 hover:bg-sand-200"
            >
              <X size={20} weight="regular" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">{children}</div>
        {footer ? <div className="px-6 pb-6 pt-2">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  )
}
