'use client'

import { useState } from 'react'
import { ArrowLeft, ArrowRight, Printer, UserPlus } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { fieldLabel, formFields, getForm } from '@/lib/ai/forms'
import { missingRequired } from '@/lib/print/helpers'
import { makeSessionId } from '@/lib/session/store'
import { Banner } from '../ui/Banner'
import { Button } from '../ui/Button'
import { Sheet } from '../ui/Sheet'
import { PrintSheet } from '../complaint/PrintSheet'
import '../../print.css'

/**
 * Preview and printed screens (FR-28..FR-33). The sheet is rendered in the
 * form language (settings.formLang), the chrome in the UI language.
 * On paper, unsure and missing marks are dropped: the writer has confirmed
 * the values, and a half-marked page would not be filed.
 */
export function Preview() {
  const { state, dispatch, settings, t } = useApp()
  const [confirming, setConfirming] = useState(false)

  const { session, profile, description } = state
  const form = session?.formId ? getForm(session.formId) : undefined
  if (!session || !form) return null

  const lang = settings.formLang
  const fields = formFields(form)
  const missing = missingRequired(form, fields, session.values, description)
  const missingTitle = missing.length === 1 ? t('ask.missingOne') : t('ask.missingMany', { count: missing.length })
  const printed = state.screen === 'printed'

  function doPrint() {
    setConfirming(false)
    window.print() // blocks until the dialog closes in Chrome (FR-32: Save as PDF lives there)
    dispatch({ type: 'PRINTED' })
  }

  function newVillager() {
    dispatch({ type: 'NEW_SESSION', sessionId: makeSessionId(), createdAt: new Date().toISOString() })
  }

  return (
    <main id="main-content" data-screen={state.screen} className="preview-main flex flex-1 flex-col">
      <div className="no-print sticky top-0 z-10 border-b border-sand-300 bg-sand-100">
        <div className="container-page flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
          <h1 tabIndex={-1} className="text-h2 font-semibold">{t('preview.title')}</h1>
          <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:[&>button]:flex-1">
            <Button variant="secondary" onClick={() => dispatch({ type: 'BACK_TO_FILLING' })}>
              <ArrowLeft size={20} weight="regular" aria-hidden="true" className="rtl:rotate-180" />
              {t('preview.back')}
            </Button>
            {printed ? (
              <Button variant="secondary" onClick={newVillager}>
                <UserPlus size={20} weight="regular" aria-hidden="true" />
                {t('preview.newVillager')}
              </Button>
            ) : null}
            <Button variant="secondary" onClick={() => (missing.length ? setConfirming(true) : doPrint())}>
              <Printer size={20} weight="regular" aria-hidden="true" />
              {t('preview.print')}
            </Button>
            <Button onClick={() => dispatch({ type: 'FORM_DONE' })}>
              {t('preview.continue')}
              <ArrowRight size={20} weight="regular" aria-hidden="true" className="rtl:rotate-180" />
            </Button>
          </div>
        </div>
      </div>

      <div className="container-page flex flex-1 flex-col gap-4 py-6">
        {missing.length ? (
          <div className="no-print">
            <Banner tone="error">
              {missingTitle}: <span lang={lang}>{missing.map((f) => fieldLabel(f, lang)).join(', ')}</span>
            </Banner>
          </div>
        ) : null}

        <div className="preview-stage rounded-2xl border border-sand-300 bg-sand-200 p-2 sm:p-6 md:p-8">
          <PrintSheet form={form} values={session.values} description={description} profile={profile} />
        </div>
      </div>

      <Sheet
        open={confirming}
        onClose={() => setConfirming(false)}
        title={missingTitle}
        description={missing.map((f) => fieldLabel(f, lang)).join(', ')}
        footer={
          <div className="flex flex-wrap gap-3">
            <Button onClick={doPrint}>{t('ask.printAnyway')}</Button>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              {t('ask.cancel')}
            </Button>
          </div>
        }
      >
        <p>{t('preview.confirmBody')}</p>
      </Sheet>
    </main>
  )
}
