'use client'
// A band of numbers read from the catalogue at build time. Nothing here is typed by hand.
import { useApp } from '@/lib/app/AppContext'
import { COMPLAINT_ROUTES } from '@/lib/complaints'

export function LandingStats() {
  const { t } = useApp()
  const stats = [
    { n: COMPLAINT_ROUTES.length, label: t('landing.stats.routes') },
    { n: new Set(COMPLAINT_ROUTES.map((r) => r.category)).size, label: t('landing.stats.categories') },
    { n: COMPLAINT_ROUTES.reduce((sum, r) => sum + r.channels.length, 0), label: t('landing.stats.channels') },
    { n: COMPLAINT_ROUTES.reduce((sum, r) => sum + r.steps.length, 0), label: t('landing.stats.steps') },
  ]
  return (
    <section aria-label={t('landing.coverage.title')} className="container-page">
      <dl className="grid grid-cols-2 border-y border-sand-300 lg:grid-cols-4">
        {stats.map((s, i) => (
          <div
            key={s.label}
            data-reveal
            style={{ '--i': i } as React.CSSProperties}
            className="flex flex-col gap-2 border-sand-300 px-0 py-6 max-lg:odd:border-e max-lg:nth-[n+3]:border-t lg:px-6 lg:first:ps-0 lg:not-first:border-s"
          >
            <dd className="heading-2 stat-num order-first max-lg:ps-0 max-lg:odd:pe-4 max-lg:even:ps-4">{s.n}</dd>
            <dt className="body-6 text-charcoal-600 max-lg:odd:pe-4 max-lg:even:ps-4">{s.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  )
}
