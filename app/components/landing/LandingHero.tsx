'use client'
// Hero (layout type A): bold Heading 1 and subheading on the inline-start side, the slanted
// dictation-to-form animation on the inline-end side (below the CTA on phones). One primary
// action, one honest proof line (all from the catalogue), one risk reversal line.
// CalmBackground stays behind. Entrance is a staggered rise (transform and opacity only).
import { useMemo } from 'react'
import { ArrowRight } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { COMPLAINT_ROUTES } from '@/lib/complaints'
import { CalmBackground } from './CalmBackground'
import { FlowToForm } from './FlowToForm'
import { buildFlowExamples } from './flowExamples'

const stagger = (i: number) => ({ '--i': i }) as React.CSSProperties

export function LandingHero() {
  const { t, lang, dispatch } = useApp()
  // The title carries its own line breaks, placed where the thought breaks.
  const lines = t('landing.title').split('\n')
  const examples = useMemo(() => buildFlowExamples(lang), [lang])
  return (
    <section id="top" className="relative isolate overflow-x-clip pb-12 pt-[calc(var(--lp-nav)+2rem)] md:pb-16 md:pt-[calc(var(--lp-nav)+3rem)]">
      <CalmBackground />
      <div className="container-page grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
        <div className="flex flex-col gap-6 lg:col-span-7">
          <h1 className="lp-enter lp-measure heading-1" style={stagger(1)}>
            {lines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h1>
          <p className="lp-enter lp-measure body-7 text-charcoal-600" style={stagger(2)}>
            {t('landing.subtitle')}
          </p>
          <div className="lp-enter flex flex-col items-start gap-3 max-sm:items-stretch" style={stagger(3)}>
            <button type="button" onClick={() => dispatch({ type: 'START' })} className="lp-btn button-lg group focus-ring">
              {t('landing.hero.ctaLong')}
              <ArrowRight size={20} weight="regular" aria-hidden="true" className="lp-arrow rtl:rotate-180" />
            </button>
            <p className="caption-1 text-charcoal-600">{t('landing.hero.risk')}</p>
          </div>
          <p className="lp-enter caption-1 border-t border-sand-300 pt-4 text-charcoal-900" style={stagger(4)}>
            {t('landing.hero.proof', { count: COMPLAINT_ROUTES.length })}
          </p>
        </div>
        <div className="lp-enter lg:col-span-5" style={stagger(4)}>
          <FlowToForm
            examples={examples}
            labels={{
              caption: t('landing.flow.caption'),
              orType: t('landing.flow.orType'),
              sample: t('landing.flow.sample'),
              matched: t('landing.flow.matched'),
              checklist: t('landing.flow.checklist'),
              alt: t('landing.flow.alt'),
            }}
          />
        </div>
      </div>
    </section>
  )
}
