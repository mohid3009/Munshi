'use client'
// The form-only screen (ADR-019): after the questions, the form or letter alone, full width,
// with no chat. It is rendered by the Workspace, so it shares useWorkspace's form logic
// (tap-to-edit, confirm, length rules, description, FR-30 missing-field check) and stays
// mounted while Preview shows: Back from Preview returns here with everything intact.
import { useState } from 'react'
import { ArrowLeft, ArrowRight, ChatCircleText, CircleNotch, PencilLine } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { textIn } from '@/lib/ai/forms'
import type { useWorkspace } from '@/lib/app/useWorkspace'
import { printConfirmText } from '@/lib/app/workspaceLogic'
import { openCount, questionFields } from '@/lib/app/questions'
import { FALLBACK_FORM_ID } from '@/lib/complaints'
import { Banner } from '../ui/Banner'
import { Button } from '../ui/Button'
import { Chip } from '../ui/Chip'
import { FormPanel } from '../workspace/FormPanel'

export function FormScreen({ w }: { w: ReturnType<typeof useWorkspace> }) {
  const { t, settings, state, dispatch, lang } = useApp()
  const [showOriginal, setShowOriginal] = useState(false)
  const { screen, form, route } = w
  if (!form) return null
  const isLetter = form.id === FALLBACK_FORM_ID && !!route
  const letterTitle = t(w.mode === 'writer' ? 'workspace.letterTitleWriter' : 'workspace.letterTitleCitizen')
  const descriptionWarning = w.warnings.some((x) => x.startsWith('description_check:'))
  const skipped = openCount(questionFields(form), w.values)
  const toQuestions = () => dispatch({ type: 'BACK_TO_QUESTIONS' })
  const toChecklist = () => {
    if (state.session?.routeId) dispatch({ type: 'NAVIGATE', target: 'checklist', session: state.session })
  }
  const continueToPreview = () => {
    // The description is set before the preview: the one already written (back from the
    // preview), else the form's own description from the story.
    if (screen === 'filling') {
      if (state.description !== null) w.editDescription(state.description)
      else w.goDescribe()
    }
    w.goPreview()
  }

  return (
    <main id="main-content" data-screen={state.screen} className="flex flex-1 flex-col">
      <div className="container-page flex max-w-3xl! flex-1 flex-col gap-6 py-6 md:py-10">
        <header className="panel flex flex-col gap-2">
          <p className="eyebrow">{t('questions.formEyebrow')}</p>
          <h1 tabIndex={-1} lang={isLetter || route ? lang : settings.formLang} className="text-h1 font-semibold outline-none">
            {route ? route.titles[lang] : isLetter ? letterTitle : textIn(form.name, settings.formLang)}
          </h1>
          {route ? (
            <p lang={lang} className="text-body-lg text-charcoal-600">
              {t('checklist.goesTo')}: {route.authority.name[lang]}
            </p>
          ) : null}
          <p className="text-body">{t('questions.formIntro')}</p>
          {w.demo ? <Chip status="accent" className="self-start">{t('errors.sampleBadge')}</Chip> : null}
          {skipped > 0 ? (
            <Button variant="ghost" className="self-start" onClick={toQuestions}>
              <ChatCircleText size={20} weight="regular" aria-hidden="true" />
              {t('questions.askAgain')}
            </Button>
          ) : null}
        </header>

        {w.busy && !w.isError ? (
          <p role="status" className="flex items-center gap-2 text-body text-charcoal-600">
            <CircleNotch size={20} weight="regular" aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
            {t('workspace.stepFill')}
          </p>
        ) : null}
        {w.isError ? (
          <Banner
            tone="error"
            action={
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={w.retry}>
                  {t('errors.retry')}
                </Button>
                {w.keyMissing ? (
                  <Button variant="secondary" onClick={w.retryWithSample}>
                    {t('errors.trySample')}
                  </Button>
                ) : null}
              </div>
            }
          >
            {t(w.errorKey)}
          </Banner>
        ) : null}

        {screen === 'describing' ? (
          <section aria-labelledby="desc-title" className="panel">
            <h2 id="desc-title" className="text-h3 font-semibold">
              <label htmlFor="desc-input">{t('workspace.describeTitle')}</label>
            </h2>
            <textarea
              id="desc-input"
              lang={settings.formLang}
              rows={6}
              value={w.description}
              onChange={(e) => w.editDescription(e.target.value)}
              aria-describedby={descriptionWarning ? 'desc-warning' : undefined}
              className="focus-ring mt-3 min-h-40 w-full rounded-lg border border-stone-500 bg-paper px-4 py-3 text-base text-charcoal-900 transition-colors duration-200 ease-munshi hover:border-charcoal-600 focus:border-brand"
            />
            {descriptionWarning ? (
              <p id="desc-warning" className="mt-2 text-body font-medium text-unsure">
                {t('workspace.warnDescription')}
              </p>
            ) : null}
            <Button variant="ghost" className="mt-2" aria-expanded={showOriginal} onClick={() => setShowOriginal((v) => !v)}>
              {showOriginal ? t('form.hideOriginal') : t('form.showOriginal')}
            </Button>
            {showOriginal ? <p className="mt-2 break-words text-body text-charcoal-600">{state.session?.story ?? ''}</p> : null}
          </section>
        ) : descriptionWarning ? (
          <Banner tone="info">{t('workspace.warnDescription')}</Banner>
        ) : null}

        <FormPanel
          form={form}
          values={w.values}
          nextAsk={w.nextAsk}
          newKeys={w.newKeys}
          editable={screen === 'filling' && !w.busy}
          onSave={w.saveField}
          onConfirm={w.confirmField}
          letter={isLetter && route ? { title: letterTitle, to: route.authority.name[lang] } : undefined}
        />

        {w.printAsk !== null ? (
          <Banner
            tone="offline"
            action={
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => w.goPreview(true)}>
                  {t('ask.printAnyway')}
                </Button>
                <Button variant="ghost" onClick={() => w.setPrintAsk(null)}>
                  {t('ask.cancel')}
                </Button>
              </div>
            }
          >
            {printConfirmText(t, w.printAsk)}
          </Banner>
        ) : null}
      </div>

      <div className="sticky bottom-0 z-10 border-t border-sand-300 bg-sand-100 pb-[env(safe-area-inset-bottom)] print:hidden">
        <div className="container-page flex max-w-3xl! flex-wrap items-center justify-between gap-3 py-4">
          <div className="flex flex-wrap gap-3 max-sm:w-full max-sm:[&>button]:flex-1">
            {route ? (
              <Button variant="ghost" onClick={toChecklist}>
                <ArrowLeft size={20} weight="regular" aria-hidden="true" className="rtl:rotate-180" />
                {t('questions.backToChecklist')}
              </Button>
            ) : null}
            <Button variant="secondary" onClick={toQuestions}>
              <ArrowLeft size={20} weight="regular" aria-hidden="true" className="rtl:rotate-180" />
              {t('questions.backToQuestions')}
            </Button>
          </div>
          <div className="flex flex-wrap gap-3 max-sm:w-full max-sm:[&>button]:flex-1">
            {screen === 'filling' ? (
              <Button variant="secondary" onClick={w.goDescribe} disabled={w.busy}>
                <PencilLine size={20} weight="regular" aria-hidden="true" />
                {t('workspace.bottomActionDescribe')}
              </Button>
            ) : null}
            <Button onClick={continueToPreview} disabled={w.busy || w.isError}>
              {t('questions.continuePreview')}
              <ArrowRight size={20} weight="regular" aria-hidden="true" className="rtl:rotate-180" />
            </Button>
          </div>
        </div>
      </div>
    </main>
  )
}
