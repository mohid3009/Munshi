'use client'
// Static product panels for the landing page. Built from the real tokens, the real
// StatusBadge, and the real route catalogue (titles, authorities, details, documents),
// so they cannot drift from the product. Values are bars, never invented answers.
// One surface per panel, hairline rows inside: no card inside a card.
import { ArrowRight, CheckCircle, Circle, PaperPlaneTilt, Phone } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { getRoute, type Channel } from '@/lib/complaints'
import type { StringKey } from '@/lib/i18n'
import { StatusBadge } from '../dashboard/StatusBadge'
import { Logo } from '../shell/Logo'

const CHANNEL_KEY: Record<Channel['type'], StringKey> = {
  online: 'nextSteps.channelOnline',
  app: 'nextSteps.channelApp',
  helpline: 'nextSteps.channelHelpline',
  whatsapp: 'nextSteps.channelWhatsapp',
  email: 'nextSteps.channelEmail',
  office: 'nextSteps.channelOffice',
  post: 'nextSteps.channelPost',
}

function PanelHead({ title }: { title: string }) {
  const { t } = useApp()
  return (
    <div className="flex items-center justify-between gap-3 border-b border-sand-300 px-4 py-3 sm:px-6">
      <p className="body-4">{title}</p>
      <span className="body-6 text-charcoal-600">{t('errors.sampleBadge')}</span>
    </div>
  )
}

function Bar({ w }: { w: string }) {
  return <span aria-hidden="true" className={`block h-3 rounded-lg bg-sand-300 ${w}`} />
}

/** Chat excerpt: a writer message, Munshi's reply, and the suggested route as a hairline row. */
export function MockChat() {
  const { t, lang } = useApp()
  const route = getRoute('tn_ration_pds')
  return (
    <div className="lp-panel flex flex-col" role="group" aria-label={t('landing.mock.formTitle')}>
      <PanelHead title={t('workspace.chatLabel')} />
      <div className="flex flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6">
        <div className="flex flex-col items-end gap-1">
          <span className="body-6 text-charcoal-600">{t('landing.mock.you')}</span>
          <p className="max-w-[85%] rounded-lg rounded-ee-sm bg-brand px-4 py-3 body-3 text-on-brand">{t('landing.mock.userMsg')}</p>
        </div>
        <div className="flex items-start gap-3">
          <Logo size={28} />
          <div className="flex min-w-0 flex-col gap-1">
            <span className="body-6 text-charcoal-600">{t('landing.mock.munshi')}</span>
            <p className="body-3">{t('landing.mock.reply')}</p>
          </div>
        </div>
      </div>
      {route ? (
        <div className="flex items-center justify-between gap-3 border-t border-sand-300 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="break-words body-1">{route.titles[lang]}</p>
            <p className="break-words body-6 text-charcoal-600">{route.authority.name[lang]}</p>
          </div>
          <ArrowRight size={20} weight="regular" aria-hidden="true" className="shrink-0 rtl:rotate-180" />
        </div>
      ) : null}
      <div className="flex items-center gap-3 border-t border-sand-300 px-4 py-3 sm:px-6">
        <span className="h-12 min-w-0 flex-1 rounded-lg border border-stone-500 bg-paper" aria-hidden="true" />
        <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-lg bg-brand text-on-brand">
          <PaperPlaneTilt size={20} weight="regular" aria-hidden="true" />
        </span>
      </div>
    </div>
  )
}

/** The live form excerpt: labels from the real catalogue, values as bars. */
export function MockForm() {
  const { t, lang } = useApp()
  const route = getRoute('tn_cm_helpline')
  const details = route?.requiredDetails ?? []
  return (
    <div className="lp-panel flex flex-col">
      <PanelHead title={t('landing.mock.formTitle')} />
      <ul className="flex flex-col">
        {details.map((d, i) => (
          <li key={d.key} className="flex items-center gap-4 border-b border-sand-300 px-4 py-4 last:border-b-0 sm:px-6">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <span className="break-words body-4">{d.label[lang]}</span>
              {i < 2 ? <Bar w={i === 0 ? 'w-2/3' : 'w-1/2'} /> : <span className="body-6 text-charcoal-600">{t('workspace.fieldEmpty')}</span>}
            </div>
            {i < 2 ? (
              <CheckCircle size={24} weight="regular" aria-hidden="true" className="shrink-0" />
            ) : (
              <Circle size={24} weight="regular" aria-hidden="true" className="shrink-0 text-stone-500" />
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The route: office, authority and how to reach it, from the catalogue. */
export function MockRoute() {
  const { t, lang } = useApp()
  const route = getRoute('tn_ration_pds')
  if (!route) return null
  return (
    <div className="lp-panel flex flex-col">
      <PanelHead title={t('workspace.routeGoesTo')} />
      <div className="flex flex-col gap-1 px-4 py-4 sm:px-6 sm:py-6">
        <p className="title-1">{route.titles[lang]}</p>
        <p className="body-3 text-charcoal-600">{route.authority.name[lang]}</p>
      </div>
      <ul className="flex flex-col">
        {route.channels.slice(0, 3).map((c, i) => (
          <li key={i} className="flex items-center gap-3 border-t border-sand-300 px-4 py-4 sm:px-6">
            <Phone size={20} weight="regular" aria-hidden="true" className="shrink-0 text-charcoal-600" />
            <div className="min-w-0 flex-1">
              <p className="break-words body-4">{t(CHANNEL_KEY[c.type])}</p>
              <p className="break-words body-6 text-charcoal-600">{c.label[lang]}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The checklist: details and documents from the catalogue, the first of each ticked. */
export function MockChecklist() {
  const { t, lang } = useApp()
  const route = getRoute('tn_cm_helpline')
  if (!route) return null
  const groups = [
    { title: t('landing.mock.details'), rows: route.requiredDetails.map((d) => d.label[lang]) },
    { title: t('landing.mock.documents'), rows: route.documents.map((d) => d.label[lang]) },
  ]
  return (
    <div className="lp-panel flex flex-col">
      <PanelHead title={t('landing.mock.checklist')} />
      {groups.map((g) => (
        <div key={g.title} className="border-b border-sand-300 last:border-b-0">
          <p className="px-4 pt-4 body-4 text-charcoal-600 sm:px-6">{g.title}</p>
          <ul className="flex flex-col px-4 pb-2 sm:px-6">
            {g.rows.map((label, i) => (
              <li key={label} className="flex items-start gap-3 py-3">
                {i === 0 ? (
                  <CheckCircle size={24} weight="regular" aria-hidden="true" className="shrink-0" />
                ) : (
                  <Circle size={24} weight="regular" aria-hidden="true" className="shrink-0 text-stone-500" />
                )}
                <span className="break-words body-3">{label}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

/** The tracker: three sample complaints with the real status badge. */
export function MockTracker() {
  const { t, lang } = useApp()
  const rows = [
    { id: 'tn_electricity_minnagam', status: 'in_progress', done: 3, total: 4 },
    { id: 'tn_ration_pds', status: 'filed', done: 4, total: 4 },
    { id: 'tn_social_security_pension', status: 'draft', done: 1, total: 6 },
  ] as const
  return (
    <div className="lp-panel flex flex-col">
      <PanelHead title={t('landing.mock.tracker')} />
      <ul className="flex flex-col">
        {rows.map((r) => {
          const route = getRoute(r.id)
          if (!route) return null
          return (
            <li key={r.id} className="flex flex-col gap-2 border-b border-sand-300 px-4 py-4 last:border-b-0 sm:px-6">
              <p className="break-words body-1">{route.titles[lang]}</p>
              <p className="break-words body-6 text-charcoal-600">
                {route.authority.name[lang]} · {t('dashboard.progress', { done: r.done, total: r.total })}
              </p>
              <StatusBadge status={r.status} className="self-start" />
            </li>
          )
        })}
      </ul>
    </div>
  )
}
