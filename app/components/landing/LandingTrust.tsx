'use client'
// Trust: what happens to your data, what it costs, where routes come from, what Munshi
// never does, and the true count of routes a person has verified.
import { Coins, FileMagnifyingGlass, Lock, Prohibit, X } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { COMPLAINT_ROUTES } from '@/lib/complaints'
import type { StringKey } from '@/lib/i18n'
import { SectionHead } from './SectionHead'

const ITEMS: ReadonlyArray<{ icon: Icon; title: StringKey; text: StringKey }> = [
  { icon: Lock, title: 'landing.trust.t1Title', text: 'landing.trust.t1Text' },
  { icon: Coins, title: 'landing.trust.t2Title', text: 'landing.trust.t2Text' },
  { icon: FileMagnifyingGlass, title: 'landing.trust.t3Title', text: 'landing.trust.t3Text' },
  { icon: Prohibit, title: 'landing.trust.t4Title', text: 'landing.trust.t4Text' },
]

const NEVER: readonly StringKey[] = ['landing.never.n1', 'landing.never.n2', 'landing.never.n3', 'landing.never.n4']

export function LandingTrust() {
  const { t } = useApp()
  const verified = COMPLAINT_ROUTES.filter((r) => r.source.verified).length
  return (
    <section id="trust" className="lp-section container-page flex flex-col gap-8">
      <SectionHead num="05" label={t('landing.trust.label')} />
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="flex flex-col gap-6 lg:col-span-5" data-reveal>
          <h2 className="heading-3">{t('landing.trust.title')}</h2>
          <p className="border-y border-sand-300 py-4 title-2">
            {t('landing.trust.status', { verified, total: COMPLAINT_ROUTES.length })}
          </p>
          <div className="flex flex-col gap-2">
            <h3 className="title-1">{t('landing.never.title')}</h3>
            <ul className="flex flex-col">
              {NEVER.map((key) => (
                <li key={key} className="flex min-h-12 items-center gap-3 border-b border-sand-300 body-3 last:border-b-0">
                  <X size={20} weight="regular" aria-hidden="true" className="shrink-0" />
                  {t(key)}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <ul className="grid content-start sm:grid-cols-2 lg:col-span-7">
          {ITEMS.map((item, i) => (
            <li
              key={item.title}
              data-reveal
              style={{ '--i': i } as React.CSSProperties}
              className="lp-row flex flex-col gap-3 py-6 sm:pe-6 sm:even:border-s sm:even:border-sand-300 sm:even:ps-6"
            >
              <item.icon size={32} weight="regular" aria-hidden="true" />
              <h3 className="title-1">{t(item.title)}</h3>
              <p className="body-3 text-charcoal-600">{t(item.text)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
