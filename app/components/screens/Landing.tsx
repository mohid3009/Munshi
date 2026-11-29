'use client'
// The landing screen: what Munshi does, in three steps, with one way forward.
// A returning user never sees it — hydration moves them past it (lib/app/hydrate.ts).
import { Buildings, Microphone, Printer } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { UI_LANGS } from '@/lib/i18n'
import type { StringKey } from '@/lib/i18n'
import { Button } from '../ui/Button'
import { Logo } from '../shell/Logo'

const STEPS: ReadonlyArray<{ icon: Icon; title: StringKey; text: StringKey }> = [
  { icon: Microphone, title: 'landing.step1Title', text: 'landing.step1Text' },
  { icon: Buildings, title: 'landing.step2Title', text: 'landing.step2Text' },
  { icon: Printer, title: 'landing.step3Title', text: 'landing.step3Text' },
]

export function Landing() {
  const { t, dispatch } = useApp()
  return (
    <main
      id="main-content"
      data-screen="landing"
      className="container-page flex flex-1 flex-col items-center justify-center gap-10 py-10 md:py-16"
    >
      <section className="flex max-w-2xl flex-col items-center gap-5 text-center">
        <div className="animate-screen-in flex items-center gap-3">
          <Logo size={44} />
          <p className="text-h2 font-semibold">{t('app.name')}</p>
        </div>
        <p className="animate-msg-in text-label font-semibold uppercase tracking-[0.14em] text-brand" style={{ animationDelay: '120ms' }}>
          {t('landing.eyebrow')}
        </p>
        <h1 className="animate-msg-in text-balance text-h1 font-semibold md:text-display" style={{ animationDelay: '240ms' }}>
          {t('landing.title')}
        </h1>
        <p className="animate-msg-in text-pretty text-body text-charcoal-600" style={{ animationDelay: '360ms' }}>
          {t('landing.subtitle')}
        </p>
        <div className="animate-msg-in mt-1" style={{ animationDelay: '480ms' }}>
          <Button onClick={() => dispatch({ type: 'START' })}>{t('landing.cta')}</Button>
        </div>
        <p className="animate-msg-in text-label text-charcoal-600" style={{ animationDelay: '560ms' }}>
          {t('landing.languagesLabel')}:{' '}
          <span lang="hi">हिन्दी</span> · <span lang="en">English</span> · <span lang="ta">தமிழ்</span>
        </p>
      </section>

      <ol className="grid w-full max-w-4xl gap-4 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li
            key={step.title}
            className="card animate-msg-in flex flex-col gap-3 p-6 text-start"
            style={{ animationDelay: `${640 + i * 120}ms` }}
          >
            <span className="inline-flex size-12 items-center justify-center rounded-lg border border-sand-300 bg-paper text-brand">
              <step.icon size={24} weight="regular" aria-hidden="true" />
            </span>
            <h2 className="text-h3 font-semibold">{t(step.title)}</h2>
            <p className="text-body text-charcoal-600">{t(step.text)}</p>
          </li>
        ))}
      </ol>

      <p className="animate-msg-in max-w-xl text-center text-label text-charcoal-600" style={{ animationDelay: '1020ms' }}>
        {t('landing.privacy')}
      </p>
    </main>
  )
}
