'use client'
// FAQ: native details elements in hairline rows. The marker rotates and the answer fades in
// (no height animation).
import { Plus } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { COMPLAINT_ROUTES } from '@/lib/complaints'
import type { StringKey } from '@/lib/i18n'
import { SectionHead } from './SectionHead'

const ITEMS: ReadonlyArray<{ q: StringKey; a: StringKey }> = [
  { q: 'landing.faq.q1', a: 'landing.faq.a1' },
  { q: 'landing.faq.q2', a: 'landing.faq.a2' },
  { q: 'landing.faq.q3', a: 'landing.faq.a3' },
  { q: 'landing.faq.q4', a: 'landing.faq.a4' },
  { q: 'landing.faq.q5', a: 'landing.faq.a5' },
  { q: 'landing.faq.q6', a: 'landing.faq.a6' },
  { q: 'landing.faq.q7', a: 'landing.faq.a7' },
  { q: 'landing.faq.q8', a: 'landing.faq.a8' },
  { q: 'landing.faq.q9', a: 'landing.faq.a9' },
]

export function LandingFaq() {
  const { t } = useApp()
  const count = COMPLAINT_ROUTES.length
  // FAQ schema (AEO): the same questions and answers the page shows, in the current language.
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: ITEMS.map((item) => ({
      '@type': 'Question',
      name: t(item.q),
      acceptedAnswer: { '@type': 'Answer', text: t(item.a, { count }) },
    })),
  }
  return (
    <section id="questions" className="lp-section container-page flex flex-col gap-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <SectionHead num="06" label={t('landing.nav.faq')} />
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        <h2 className="heading-3 lg:col-span-4" data-reveal>
          {t('landing.faq.title')}
        </h2>
        <div className="flex flex-col border-b border-sand-300 lg:col-span-8" data-reveal>
          {ITEMS.map((item) => (
            <details key={item.q} className="lp-faq border-t border-sand-300">
              <summary className="focus-ring flex min-h-12 items-center justify-between gap-4 rounded-lg py-4">
                <span className="title-2">{t(item.q)}</span>
                <Plus size={20} weight="regular" aria-hidden="true" className="lp-faq-icon shrink-0" />
              </summary>
              <p className="lp-faq-answer max-w-2xl pb-4 body-3 text-charcoal-600">{t(item.a, { count })}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
