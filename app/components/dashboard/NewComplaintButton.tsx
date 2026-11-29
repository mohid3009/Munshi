'use client'

import { useState } from 'react'
import { Plus } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { makeSessionId } from '@/lib/session/store'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Sheet } from '../ui/Sheet'

/** Starts a complaint. In writer mode it first asks, optionally, who the complaint is for. */
export function NewComplaintButton({ className }: { className?: string }) {
  const { t, state, dispatch } = useApp()
  const [asking, setAsking] = useState(false)
  const [person, setPerson] = useState('')

  function start(onBehalfOf?: string) {
    const name = onBehalfOf?.trim()
    dispatch({ type: 'NEW_COMPLAINT', sessionId: makeSessionId(), createdAt: new Date().toISOString(), ...(name ? { onBehalfOf: name } : {}) })
  }

  return (
    <>
      <Button className={className} onClick={() => (state.mode === 'writer' ? setAsking(true) : start())}>
        <Plus size={20} weight="regular" aria-hidden="true" />
        {t('dashboard.newComplaint')}
      </Button>
      <Sheet open={asking} onClose={() => setAsking(false)} title={t('dashboard.forWhomTitle')} closeLabel={t('settings.close')}>
        <form
          className="space-y-6"
          onSubmit={(e) => {
            e.preventDefault()
            start(person)
          }}
        >
          <Input label={t('dashboard.forWhomName')} hint={t('dashboard.forWhomHint')} value={person} onChange={(e) => setPerson(e.target.value)} autoComplete="off" />
          <div className="flex flex-wrap gap-2">
            <Button type="submit">{t('dashboard.start')}</Button>
            <Button variant="secondary" onClick={() => setAsking(false)}>
              {t('dashboard.cancel')}
            </Button>
          </div>
        </form>
      </Sheet>
    </>
  )
}
