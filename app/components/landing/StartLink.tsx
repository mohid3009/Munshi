'use client'
// The landing's Start: a real link (open in a new tab, middle-click and copy work; the app
// resolves /dashboard and sends a first-time visitor through language and setup), while a
// plain click dispatches START exactly as the button did.
import { useApp } from '@/lib/app/AppContext'

export function StartLink({ className, style, onStart, children }: {
  className?: string
  style?: React.CSSProperties
  onStart?: () => void
  children: React.ReactNode
}) {
  const { dispatch } = useApp()
  return (
    <a
      href="/dashboard"
      className={className}
      style={style}
      onClick={(e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        onStart?.()
        dispatch({ type: 'START' })
      }}
    >
      {children}
    </a>
  )
}
