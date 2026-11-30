'use client'
// The Munshi workspace (PRD 6, 8): a chat-style assistant. Left, the conversation and a
// text box; right, the live form. Since ADR-019 the chat is only for describing the
// problem and choosing the route; the form screens (filling, describing) render the
// form-only FormScreen with the same hook. Orchestration lives in lib/app/useWorkspace.ts;
// the reducer owns every transition.
import '../../workspace.css'
import { printConfirmText } from '@/lib/app/workspaceLogic'
import { useState } from 'react'
import { useApp } from '@/lib/app/AppContext'
import { textIn } from '@/lib/ai/forms'
import { FALLBACK_FORM_ID } from '@/lib/complaints'
import { useWorkspace } from '@/lib/app/useWorkspace'
import { ListChecks } from '@phosphor-icons/react'
import { Banner } from '../ui/Banner'
import { Button } from '../ui/Button'
import { Chip } from '../ui/Chip'
import { ChatLog } from '../workspace/ChatLog'
import { Composer } from '../workspace/Composer'
import { useVoiceComposer } from '@/lib/hooks/useVoiceComposer'
import { FormPanel } from '../workspace/FormPanel'
import { FormScreen } from './FormScreen'

export function Workspace() {
  const { t, settings, state, lang } = useApp()
  const w = useWorkspace()
  const voice = useVoiceComposer({ value: w.text, onChange: w.onTextChange, inputRef: w.inputRef })
  const [showOriginal, setShowOriginal] = useState(false)

  const { screen, form } = w
  const story = state.session?.story ?? ''
  const descriptionWarning = w.warnings.some((x) => x.startsWith('description_check:'))
  const isLetter = form?.id === FALLBACK_FORM_ID && !!w.route
  const showForm = form && (screen === 'filling' || screen === 'describing')

  if (showForm) return <FormScreen w={w} />

  return (
    <main id="main-content" data-screen={state.screen} className="flex flex-1 flex-col">
      <h1 className="sr-only" lang={form && !isLetter ? settings.formLang : undefined}>
        {isLetter ? t(w.mode === 'writer' ? 'workspace.letterTitleWriter' : 'workspace.letterTitleCitizen') : form ? textIn(form.name, settings.formLang) : t('app.name')}
      </h1>
      <div className="container-page grid flex-1 content-start gap-6 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-8">
        <div className="panel flex min-w-0 flex-col gap-4">
          {w.demo ? <Chip status="accent" className="self-start">{t('errors.sampleBadge')}</Chip> : null}
          <ChatLog
            micHint={voice.ready && voice.available}
            messages={w.messages}
            choosing={screen === 'choosingForm' && !w.isError}
            onAccept={w.acceptRoute}
            onNoneFit={w.noneFit}
            quickList={w.quickList}
            onQuick={w.quick}
            announce={w.announce}
          />
          {showForm ? (
            <a href="#workspace-form" className="focus-ring inline-flex min-h-12 items-center self-start rounded-lg px-3 font-semibold text-tertiary underline underline-offset-4 hover:text-tertiary-strong md:hidden">
              {t('workspace.formJump')}
            </a>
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
          {w.keyMissing && screen === 'listening' && !w.isError ? <Banner tone="info">{t('errors.aiKeyNotSet')}</Banner> : null}
          {descriptionWarning ? <Banner tone="info">{t('workspace.warnDescription')}</Banner> : null}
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

        <div className="flex min-w-0 flex-col gap-6 md:sticky md:top-4 md:max-h-[calc(100dvh-2rem)] md:self-start md:overflow-y-auto">
          {screen === 'describing' ? (
            <section aria-labelledby="desc-title" className="panel">
              <h2 id="desc-title" className="text-h3 font-semibold">
                {t('workspace.describeTitle')}
              </h2>
              <label htmlFor="desc-input" className="sr-only">
                {t('workspace.describeTitle')}
              </label>
              <textarea
                id="desc-input"
                rows={6}
                value={w.description}
                onChange={(e) => w.editDescription(e.target.value)}
                className="focus-ring mt-3 min-h-40 w-full rounded-lg border border-stone-500 bg-paper px-4 py-3 text-base text-charcoal-900 transition-colors duration-200 ease-munshi hover:border-charcoal-600 focus:border-brand"
              />
              <Button variant="ghost" className="mt-2" aria-expanded={showOriginal} onClick={() => setShowOriginal((v) => !v)}>
                {showOriginal ? t('form.hideOriginal') : t('form.showOriginal')}
              </Button>
              {showOriginal ? <p className="mt-2 break-words text-body text-charcoal-600">{story}</p> : null}
            </section>
          ) : null}
          {showForm ? (
            <FormPanel
              form={form}
              values={w.values}
              nextAsk={w.nextAsk}
              newKeys={w.newKeys}
              editable={screen === 'filling' && !w.busy}
              onSave={w.saveField}
              onConfirm={w.confirmField}
              letter={
                isLetter && w.route
                  ? { title: t(w.mode === 'writer' ? 'workspace.letterTitleWriter' : 'workspace.letterTitleCitizen'), to: w.route.authority.name[lang] }
                  : undefined
              }
            />
          ) : (
            <div className="panel flex flex-col gap-6">
              <div className="flex items-start gap-3 text-charcoal-600">
                <ListChecks size={24} weight="regular" aria-hidden="true" className="shrink-0" />
                <p className="text-body-lg">{t('workspace.formEmpty')}</p>
              </div>
              {/* Skeleton of the form rows: pulses only while Munshi is working. */}
              <div aria-hidden="true" className="flex flex-col gap-4">
                {['w-1/3', 'w-2/3', 'w-1/2', 'w-3/4'].map((width, i) => (
                  <div key={i} className="flex flex-col gap-2">
                    <span className="skeleton block h-3 w-1/4" data-busy={w.busy && !w.isError} />
                    <span className={`skeleton block h-5 ${width}`} data-busy={w.busy && !w.isError} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="sticky bottom-0 z-10 border-t border-sand-300 bg-sand-100 pb-[env(safe-area-inset-bottom)] print:hidden">
        <div className="container-page grid gap-6 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-8">
          <Composer value={w.text} onChange={w.onTextChange} onSubmit={w.submit} inputRef={w.inputRef} busy={w.busy && !w.isError} voice={voice} />
        </div>
      </div>
    </main>
  )
}
