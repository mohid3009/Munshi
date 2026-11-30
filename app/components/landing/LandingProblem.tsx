'use client'
// Problem to solution in one section: what usually goes wrong, and what the same person does
// with Munshi. Two plain lists (no boxes), icon plus words on every row.
import { Check, X } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import type { StringKey } from '@/lib/i18n'
import { SectionHead } from './SectionHead'

const BEFORE: readonly StringKey[] = ['landing.problem.b1', 'landing.problem.b2', 'landing.problem.b3']
const AFTER: readonly StringKey[] = ['landing.problem.a1', 'landing.problem.a2', 'landing.problem.a3']

export function LandingProblem() {
  const { t } = useApp()
  const columns = [
    { title: t('landing.problem.beforeTitle'), keys: BEFORE, Icon: X, muted: true },
    { title: t('landing.problem.afterTitle'), keys: AFTER, Icon: Check, muted: false },
  ]
  return (
    <section className="lp-section container-page flex flex-col gap-8">
      <SectionHead num="01" label={t('landing.problem.label')} />
      <h2 className="heading-3 lp-measure" data-reveal>
        {t('landing.problem.title')}
      </h2>
      <div className="grid gap-8 md:grid-cols-2 md:gap-12">
        {columns.map((column, c) => (
          <div key={column.title} className="flex flex-col gap-2" data-reveal style={{ '--i': c } as React.CSSProperties}>
            <h3 className="title-1">{column.title}</h3>
            <ul className="flex flex-col">
              {column.keys.map((key) => (
                <li key={key} className={`lp-row flex min-h-12 items-start gap-3 py-3 body-3 ${column.muted ? 'text-charcoal-600' : ''}`}>
                  <column.Icon size={20} weight="regular" aria-hidden="true" className="mt-0.5 shrink-0" />
                  {t(key)}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
