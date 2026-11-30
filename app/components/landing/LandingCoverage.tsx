'use client'
// Coverage: every route in the catalogue (complaints/tn/*.json), with its authority and
// its true verification status. Count, order and wording come from data and locales.
import { CheckCircle, Warning } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { COMPLAINT_ROUTES } from '@/lib/complaints'
import { SectionHead } from './SectionHead'

export function LandingCoverage() {
  const { t, lang } = useApp()
  return (
    <section id="coverage" className="lp-section container-page flex flex-col gap-8">
      <SectionHead num="04" label={t('landing.coverage.label')} />
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="flex flex-col gap-4 lg:col-span-4" data-reveal>
          <h2 className="heading-3">{t('landing.coverage.title')}</h2>
          <p className="heading-2 stat-num">{COMPLAINT_ROUTES.length}</p>
          <p className="body-4 text-charcoal-600">
            {t('landing.coverage.count', { count: COMPLAINT_ROUTES.length })}
          </p>
          <p className="body-7 text-charcoal-600">{t('landing.coverage.intro')}</p>
        </div>
        <ol className="grid border-b border-sand-300 md:grid-cols-2 md:gap-x-8 lg:col-span-8">
          {COMPLAINT_ROUTES.map((route, i) => (
            <li
              key={route.id}
              data-reveal
              style={{ '--i': i % 4 } as React.CSSProperties}
              className="lp-row flex items-start gap-4 py-4"
            >
              <span aria-hidden="true" className="eyebrow pt-0.5 text-charcoal-900">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <h3 className="break-words body-1">{route.titles[lang]}</h3>
                <p className="break-words body-6 text-charcoal-600">
                  {t('landing.coverage.goesTo')}: {route.authority.name[lang]}
                </p>
                <p className="flex items-center gap-2 body-4 text-charcoal-600">
                  {route.source.verified ? (
                    <CheckCircle size={16} weight="regular" aria-hidden="true" />
                  ) : (
                    <Warning size={16} weight="regular" aria-hidden="true" />
                  )}
                  {route.source.verified ? t('landing.coverage.verified') : t('landing.coverage.unverified')}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
