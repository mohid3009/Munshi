'use client'
// What you get: four outcomes in a hairline grid (no boxes).
import { ClipboardText, ListChecks, MapPinLine, Signpost } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import type { StringKey } from '@/lib/i18n'
import { SectionHead } from './SectionHead'

const ITEMS: ReadonlyArray<{ icon: Icon; title: StringKey; text: StringKey }> = [
  { icon: Signpost, title: 'landing.get.i1Title', text: 'landing.get.i1Text' },
  { icon: ListChecks, title: 'landing.get.i2Title', text: 'landing.get.i2Text' },
  { icon: MapPinLine, title: 'landing.get.i3Title', text: 'landing.get.i3Text' },
  { icon: ClipboardText, title: 'landing.get.i4Title', text: 'landing.get.i4Text' },
]

export function LandingBenefits() {
  const { t } = useApp()
  return (
    <section className="lp-section container-page flex flex-col gap-8">
      <SectionHead num="02" label={t('landing.get.label')} />
      <h2 className="heading-3 max-w-3xl" data-reveal>
        {t('landing.get.title')}
      </h2>
      <ul className="grid border-b border-sand-300 sm:grid-cols-2 lg:grid-cols-4">
        {ITEMS.map((item, i) => (
          <li
            key={item.title}
            data-reveal
            style={{ '--i': i } as React.CSSProperties}
            className="lp-row flex flex-col gap-3 py-6 sm:pe-6 lg:px-6 lg:first:ps-0 lg:last:pe-0"
          >
            <item.icon size={32} weight="regular" aria-hidden="true" />
            <h3 className="title-1">{t(item.title)}</h3>
            <p className="body-3 text-charcoal-600">{t(item.text)}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
