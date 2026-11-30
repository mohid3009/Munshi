'use client'
// How it works: three steps. From lg the product panel is sticky and follows the step in
// view (IntersectionObserver only; nothing is scroll-jacked). Below lg each step carries
// its own panel. The active panel crossfades; the stack is as tall as its tallest panel,
// so nothing shifts.
import { useEffect, useRef, useState } from 'react'
import { useApp } from '@/lib/app/AppContext'
import type { StringKey } from '@/lib/i18n'
import { MockChecklist, MockForm, MockRoute } from './Mocks'
import { SectionHead } from './SectionHead'

const STEPS: ReadonlyArray<{ title: StringKey; text: StringKey; Mock: () => React.JSX.Element | null }> = [
  { title: 'landing.how.s1Title', text: 'landing.how.s1Text', Mock: MockForm },
  { title: 'landing.how.s2Title', text: 'landing.how.s2Text', Mock: MockRoute },
  { title: 'landing.how.s3Title', text: 'landing.how.s3Text', Mock: MockChecklist },
]

export function LandingHow() {
  const { t } = useApp()
  const [active, setActive] = useState(0)
  const steps = useRef<Array<HTMLLIElement | null>>([])

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.step))
        }
      },
      { rootMargin: '-30% 0px -50% 0px' },
    )
    for (const el of steps.current) if (el) observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <section id="how" className="lp-section container-page flex flex-col gap-8">
      <SectionHead num="03" label={t('landing.how.label')} />
      <h2 className="heading-3 max-w-3xl" data-reveal>
        {t('landing.how.title')}
      </h2>
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        <ol className="flex flex-col lg:col-span-5">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              ref={(el) => {
                steps.current[i] = el
              }}
              data-step={i}
              data-active={active === i}
              className="lp-step flex flex-col gap-6 py-8 lg:min-h-56"
            >
              <div className="flex items-start gap-4" data-reveal>
                <span aria-hidden="true" className="lp-step-num eyebrow text-charcoal-900">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="flex min-w-0 flex-col gap-2">
                  <h3 className="heading-5">{t(step.title)}</h3>
                  <p className="body-7 text-charcoal-600">{t(step.text)}</p>
                </div>
              </div>
              <div className="lg:hidden" data-reveal data-theme="light">
                <step.Mock />
              </div>
            </li>
          ))}
        </ol>
        <div className="hidden lg:col-span-7 lg:block">
          <div className="sticky top-[calc(var(--lp-nav)+1.5rem)] flex flex-col gap-3">
            <div className="lp-stack">
              {STEPS.map((step, i) => (
                <div key={step.title} data-theme="light" data-active={active === i} aria-hidden={active !== i}>
                  <step.Mock />
                </div>
              ))}
            </div>
            <p className="body-6 text-charcoal-600">{t('landing.mock.note')}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
