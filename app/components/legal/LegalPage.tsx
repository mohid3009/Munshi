'use client'
// Plain legal page (Privacy, Terms): sand page, readable measure, a way back to Munshi.
// Text comes from the `legal` locale namespace and describes how the app really works.
import '../../landing.css'
import '../landing/type.css'
import Link from 'next/link'
import { ArrowLeft } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { AppBackdrop } from '../shell/AppBackdrop'
import type { StringKey } from '@/lib/i18n'

type Pair = readonly [heading: StringKey, text: StringKey]

const PAGES: Record<'privacy' | 'terms', { title: StringKey; sections: readonly Pair[] }> = {
  privacy: {
    title: 'legal.privacy.title',
    sections: [
      ['legal.privacy.h1', 'legal.privacy.p1'],
      ['legal.privacy.h2', 'legal.privacy.p2'],
      ['legal.privacy.h3', 'legal.privacy.p3'],
      ['legal.privacy.h4', 'legal.privacy.p4'],
      ['legal.privacy.h5', 'legal.privacy.p5'],
    ],
  },
  terms: {
    title: 'legal.terms.title',
    sections: [
      ['legal.terms.h1', 'legal.terms.p1'],
      ['legal.terms.h2', 'legal.terms.p2'],
      ['legal.terms.h3', 'legal.terms.p3'],
      ['legal.terms.h4', 'legal.terms.p4'],
    ],
  },
}

export function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const { t } = useApp()
  const page = PAGES[kind]
  return (
    <>
      <a href="#main-content" className="skip-link">
        {t('app.skipToContent')}
      </a>
      <AppBackdrop variant="read" />
      <main id="main-content" className="container-page flex flex-1 flex-col py-10 md:py-16">
       <div className="panel mx-auto flex w-full max-w-3xl flex-col gap-8">
        <Link
          href="/"
          className="focus-ring body-1 -ms-3 inline-flex min-h-12 w-fit items-center gap-2 rounded-lg px-3 transition-colors duration-300 ease-munshi hover:bg-sand-200"
        >
          <ArrowLeft size={20} weight="regular" aria-hidden="true" className="rtl:rotate-180" />
          {t('legal.back')}
        </Link>
        <h1 className="heading-2 lp-legal-measure">{t(page.title)}</h1>
        <div className="lp-legal-measure flex flex-col gap-8">
          {page.sections.map(([heading, text]) => (
            <section key={heading} className="flex flex-col gap-2">
              <h2 className="heading-6">{t(heading)}</h2>
              <p className="body-3 text-charcoal-600">{t(text)}</p>
            </section>
          ))}
        </div>
       </div>
      </main>
    </>
  )
}
