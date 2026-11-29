'use client'

import { Button } from '../ui/Button'
import { Sheet } from '../ui/Sheet'

interface Props {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  body: string
  yes: string
  cancel: string
  closeLabel: string
}

/** Confirm sheet for a permanent delete. Sheet returns focus to the trigger on cancel. */
export function ConfirmDelete({ open, onClose, onConfirm, title, body, yes, cancel, closeLabel }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title={title} closeLabel={closeLabel}>
      <div className="space-y-6">
        <p className="text-body">{body}</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={onConfirm}>{yes}</Button>
          <Button variant="secondary" onClick={onClose}>
            {cancel}
          </Button>
        </div>
      </div>
    </Sheet>
  )
}
