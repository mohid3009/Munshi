'use client'

import { CaretRight, CheckCircle } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { UI_LANGS } from '@/lib/i18n'
import { Logo } from '../shell/Logo'

/** The greeting in the three scripts Munshi speaks. Brand art, not UI copy: it never changes with the UI language. */
const GREETINGS = [
  { lang: 'hi', text: 'नमस्ते' },
  { lang: 'en', text: 'Welcome' },
  { lang: 'ta', text: 'வணக்கம்' },
] as const

/** A form drawn as bars: label, value, and a highlight bar on the line to check. Decorative only. */
function FormSketch() {
  const rows = [
    { w: 'w-2/3', tick: true },
    { w: 'w-1/2', tick: true },
    { w: 'w-3/4', mark: true },
    { w: 'w-2/5' },
  ]
  return (
    <div aria-hidden="true" className="card animate-screen-in hidden max-w-sm flex-col gap-4 [animation-delay:240ms] md:flex">
      <div className="flex items-center gap-3">
        <Logo size={24} />
        <span className="skeleton h-2 w-1/3" />
      </div>
      {rows.map((r, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <span className="skeleton h-2 w-1/4" />
            <span
              className={`animate-rule-in h-3 rounded-lg bg-charcoal-900 ${r.w}`}
              style={{ animationDelay: `${480 + i * 140}ms` }}
            />
            {r.mark ? <span className="animate-rule-in h-1 w-1/2 rounded-lg bg-charcoal-600" style={{ animationDelay: '1000ms' }} /> : null}
          </div>
          {r.tick ? (
            <CheckCircle size={20} weight="regular" className="shrink-0 text-ok" />
          ) : (
            <span className="size-5 shrink-0" />
          )}
        </div>
      ))}
    </div>
  )
}

export function LanguagePicker() {
  const { t, dispatch } = useApp()
  return (
    <main id="main-content" data-screen="language" className="container-page flex flex-1 items-center py-10 md:py-16">
      <div className="grid w-full items-center gap-10 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:gap-16">
        <section className="flex flex-col gap-6">
          <div className="animate-screen-in flex items-center gap-3">
            <Logo size={48} />
            <p className="text-h2 font-semibold">{t('app.name')}</p>
          </div>
          <p aria-hidden="true" className="flex flex-wrap gap-x-4 text-h2 font-semibold text-brand md:flex-col md:text-display">
            {GREETINGS.map((g, i) => (
              <span key={g.lang} lang={g.lang} className="animate-msg-in" style={{ animationDelay: `${120 + i * 120}ms` }}>
                {g.text}
              </span>
            ))}
          </p>
          <FormSketch />
        </section>

        <section className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-h1 font-semibold">{t('langPicker.title')}</h1>
            <p className="text-body text-charcoal-600">{t('langPicker.subtitle')}</p>
          </div>
          <ul className="flex flex-col gap-4">
            {UI_LANGS.map((l, i) => (
              <li key={l.code} className="animate-msg-in" style={{ animationDelay: `${360 + i * 100}ms` }}>
                <button
                  type="button"
                  lang={l.code}
                  dir={l.dir}
                  onClick={() => dispatch({ type: 'SET_LANG', uiLang: l.code })}
                  className="group focus-ring flex min-h-20 w-full items-center justify-between gap-4 rounded-2xl border border-stone-500 bg-sand-100 px-6 py-4 text-start text-h2 font-semibold transition-[transform,background-color,border-color] duration-200 ease-munshi hover:border-brand hover:bg-sand-200 active:scale-[0.98]"
                >
                  {l.native}
                  <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-lg border border-sand-300 bg-paper text-brand transition-transform duration-300 ease-munshi group-hover:translate-x-1 rtl:group-hover:-translate-x-1">
                    <CaretRight size={24} weight="regular" aria-hidden="true" className="rtl:rotate-180" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  )
}
