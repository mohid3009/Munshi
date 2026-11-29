'use client'

import { Button } from '../ui/Button'

interface Props {
  label: string
  onClick: () => void
  disabled?: boolean
  loading?: boolean
}

/** One primary action that changes with state (PRD 11.1). */
export function BottomBar({ label, onClick, disabled, loading }: Props) {
  return (
    <div className="sticky bottom-0 z-10 border-t border-sand-300 bg-sand-50 pb-[env(safe-area-inset-bottom)] print:hidden">
      <div className="container-page flex justify-end py-3">
        <Button onClick={onClick} disabled={disabled} loading={loading} className="w-full md:min-w-64 md:w-auto">
          {label}
        </Button>
      </div>
    </div>
  )
}
