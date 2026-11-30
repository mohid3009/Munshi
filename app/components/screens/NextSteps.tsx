'use client'
// The next-steps screen: where to go, how, what to do with the letter, what to do
// if nothing happens, and how to track it. Everything shown comes from the route
// data (a phone, link or office that is not in the data is never displayed).
import '../../workspace.css'
import { useEffect, useRef, useState } from 'react'
import {
  Buildings,
  CaretDoubleUp,
  Check,
  Clock,
  Copy,
  DeviceMobile,
  EnvelopeSimple,
  FloppyDisk,
  Globe,
  PaperPlaneTilt,
  Phone,
  Printer,
  WhatsappLogo,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { letterText, orderChannels, telHref, tickedDocuments } from '@/lib/app/workspaceLogic'
import { getForm } from '@/lib/ai/forms'
import { checklistForRoute, getRoute, type Channel } from '@/lib/complaints'
import type { StringKey } from '@/lib/i18n'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { PrintSheet } from '../complaint/PrintSheet'
import { ExternalLink, LinkButton, RouteNotices } from '../complaint/RouteNotices'

const CHANNEL_ICON: Record<Channel['type'], Icon> = {
  online: Globe,
  app: DeviceMobile,
  helpline: Phone,
  whatsapp: WhatsappLogo,
  email: EnvelopeSimple,
  office: Buildings,
  post: PaperPlaneTilt,
}

const CHANNEL_NAME = {
  online: 'nextSteps.channelOnline',
  app: 'nextSteps.channelApp',
  helpline: 'nextSteps.channelHelpline',
  whatsapp: 'nextSteps.channelWhatsapp',
  email: 'nextSteps.channelEmail',
  office: 'nextSteps.channelOffice',
  post: 'nextSteps.channelPost',
} as const satisfies Record<Channel['type'], StringKey>

const reveal = (i: number) => ({ '--d': `${Math.min(i, 6) * 100}ms` }) as React.CSSProperties

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 border-t border-sand-300 pt-6">
      <h2 id={id} className="text-h2 font-semibold">
        {title}
      </h2>
      {children}
    </section>
  )
}

export function NextSteps() {
  const { t, lang, settings, state, dispatch } = useApp()
  const heading = useRef<HTMLHeadingElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [copied, setCopied] = useState<string | null>(null)
  const [reference, setReference] = useState('')

  useEffect(() => heading.current?.focus(), [])
  useEffect(() => () => clearTimeout(timer.current), [])

  const session = state.session
  const route = session?.routeId ? getRoute(session.routeId) : undefined
  if (!session || !route) return null
  const form = session.formId ? getForm(session.formId) : undefined
  const isLetter = form?.id === 'fallback_letter'
  const documents = tickedDocuments(checklistForRoute(route).documents.items, session.checklist, lang)

  async function copy(id: string, text: string) {
    let next = id
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      next = 'fail'
    }
    setCopied(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(null), 3000)
  }

  // A plain function, not a component: a component defined here would remount on every render and drop focus.
  const copyButton = (id: string, text: string, children: React.ReactNode, label?: string) => (
    <Button variant="secondary" aria-label={label} onClick={() => void copy(id, text)}>
      {copied === id ? <Check size={20} weight="regular" aria-hidden="true" /> : <Copy size={20} weight="regular" aria-hidden="true" />}
      {copied === id ? t('nextSteps.copied') : children}
    </Button>
  )

  const channels = orderChannels(route.channels)

  return (
    <main id="main-content" data-screen={state.screen} className="flex flex-1 flex-col">
      <div className="container-page flex max-w-3xl flex-1 flex-col py-6 md:py-10">
       <div className="panel flex flex-col gap-6">
        <header className="flex flex-col gap-2">
          <h1 ref={heading} tabIndex={-1} className="text-h1 font-semibold outline-none">
            {t('nextSteps.title')}
          </h1>
          <p lang={lang} className="text-body-lg text-charcoal-600">
            {route.titles[lang]}
          </p>
        </header>
        <p aria-live="polite" className="sr-only">
          {copied === 'fail' ? t('nextSteps.copyFailed') : copied ? t('nextSteps.copied') : ''}
        </p>
        {copied === 'fail' ? <p className="text-body font-medium text-missing">{t('nextSteps.copyFailed')}</p> : null}

        <Section id="ns-where" title={t('nextSteps.whereTitle')}>
          <ul className="flex flex-col gap-4">
            {channels.map((c, i) => {
              const ChannelIcon = CHANNEL_ICON[c.type]
              return (
                <li key={i} className="ws-reveal flex items-start gap-3" style={reveal(i)}>
                  <ChannelIcon size={24} weight="regular" aria-hidden="true" className="mt-1 shrink-0 text-tertiary" />
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <p lang={lang} className="break-words text-body-lg">
                      <span className="sr-only">{t(CHANNEL_NAME[c.type])}: </span>
                      {c.label[lang]}
                    </p>
                    {c.hours ? (
                      <p className="text-label text-charcoal-600">
                        {t('nextSteps.hours')}: {c.hours}
                      </p>
                    ) : null}
                    {c.url ? (
                      <div className="flex flex-col items-start gap-1">
                        <LinkButton href={c.url}>{t('nextSteps.openLink')}</LinkButton>
                        <p className="break-all text-label text-charcoal-600">{c.url}</p>
                      </div>
                    ) : null}
                    {c.phone ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={telHref(c.phone)}
                          className="focus-ring inline-flex min-h-12 items-center gap-2 rounded-lg border border-stone-500 px-4 text-base font-semibold hover:bg-sand-200"
                        >
                          <Phone size={20} weight="regular" aria-hidden="true" />
                          <span className="sr-only">{t('nextSteps.call')} </span>
                          <span dir="ltr">{c.phone}</span>
                        </a>
                        {copyButton(`phone-${i}`, c.phone, t('nextSteps.copyNumber'), `${t('nextSteps.copyNumber')} ${c.phone}`)}
                      </div>
                    ) : null}
                    {c.email ? (
                      <a href={`mailto:${c.email}`} className="focus-ring inline-flex min-h-12 items-center break-all rounded-lg font-semibold text-tertiary underline underline-offset-4 hover:text-tertiary-strong">
                        {c.email}
                      </a>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ul>
        </Section>

        <Section id="ns-how" title={t('nextSteps.howTitle')}>
          <ol className="flex flex-col gap-4">
            {route.steps.map((s, i) => {
              const StepIcon = s.channel ? CHANNEL_ICON[s.channel] : null
              return (
                <li key={s.order} className="ws-reveal flex items-start gap-3" style={reveal(i)}>
                  <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-tertiary text-label font-semibold text-tertiary">
                    {s.order}
                  </span>
                  <div lang={lang} className="min-w-0 flex-1">
                    <p className="flex items-start gap-2 break-words text-body-lg font-semibold">
                      {StepIcon ? <StepIcon size={20} weight="regular" aria-hidden="true" className="mt-1 shrink-0 text-charcoal-600" /> : null}
                      <span>{s.title[lang]}</span>
                    </p>
                    <p className="break-words text-body">{s.detail[lang]}</p>
                    {s.where ? <p className="break-words text-label text-charcoal-600">{s.where[lang]}</p> : null}
                  </div>
                </li>
              )
            })}
          </ol>
        </Section>

        {form ? (
          <Section id="ns-letter" title={t(isLetter ? 'nextSteps.letterTitle' : 'nextSteps.formTitle')}>
            <p className="text-body">{t('nextSteps.attachTip')}</p>
            {documents.length > 0 ? (
              <p lang={lang} className="break-words text-body">
                <span className="font-semibold">{t('nextSteps.tickedDocuments')}: </span>
                {documents.join(', ')}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {copyButton('letter', letterText(form, session.values, settings.formLang), t(isLetter ? 'nextSteps.copyLetter' : 'nextSteps.copyForm'))}
              <Button variant="secondary" onClick={() => window.print()}>
                <Printer size={20} weight="regular" aria-hidden="true" />
                {t('nextSteps.print')}
              </Button>
            </div>
          </Section>
        ) : null}

        {route.expectedTimeline ? (
          <Section id="ns-time" title={t('nextSteps.timeTitle')}>
            <p lang={lang} className="flex items-start gap-2 break-words text-body-lg">
              <Clock size={24} weight="regular" aria-hidden="true" className="mt-1 shrink-0 text-brand" />
              {route.expectedTimeline.text[lang]}
            </p>
          </Section>
        ) : null}

        {route.escalation.length > 0 ? (
          <Section id="ns-escalate" title={t('nextSteps.escalationTitle')}>
            <ol className="flex flex-col gap-4">
              {route.escalation.map((e, i) => (
                <li key={e.level} className="ws-reveal flex items-start gap-3" style={reveal(i)}>
                  <CaretDoubleUp size={24} weight="regular" aria-hidden="true" className="mt-1 shrink-0 text-brand" />
                  <div lang={lang} className="min-w-0 flex-1">
                    <p className="break-words text-body-lg font-semibold">
                      <span className="text-label font-semibold text-charcoal-600">{t('nextSteps.level', { n: e.level })}: </span>
                      {e.title[lang]}
                    </p>
                    <p className="break-words text-body">{e.detail[lang]}</p>
                    {e.url ? <ExternalLink href={e.url}>{t('nextSteps.openLink')}</ExternalLink> : null}
                  </div>
                </li>
              ))}
            </ol>
          </Section>
        ) : null}

        <Section id="ns-track" title={t('nextSteps.trackTitle')}>
          <p lang={lang} className="break-words text-body">
            {route.statusTracking.how[lang]}
          </p>
          {route.statusTracking.url ? (
            <div className="flex flex-col items-start gap-1">
              <LinkButton href={route.statusTracking.url}>{t('nextSteps.openLink')}</LinkButton>
              <p className="break-all text-label text-charcoal-600">{route.statusTracking.url}</p>
            </div>
          ) : null}
        </Section>

        <footer className="flex flex-col gap-3 border-t border-sand-300 pt-6">
          <p className="break-words text-label text-charcoal-600">
            {t('nextSteps.source')}:{' '}
            <a href={route.source.url} target="_blank" rel="noopener noreferrer" className="focus-ring break-all text-tertiary underline underline-offset-4 hover:text-tertiary-strong">
              {route.source.url}
            </a>
            {' · '}
            {t('nextSteps.retrieved', { date: route.source.retrievedAt })}
          </p>
          <RouteNotices route={route} />
        </footer>

        <section aria-labelledby="ns-filed" className="flex flex-col gap-4 border-t border-charcoal-900 pt-6">
          <h2 id="ns-filed" className="text-h2 font-semibold">
            {t('nextSteps.filedTitle')}
          </h2>
          <Input
            label={t('nextSteps.refLabel')}
            hint={t('nextSteps.refHint')}
            value={reference}
            maxLength={60}
            autoComplete="off"
            onChange={(e) => setReference(e.target.value)}
          />
          <div className="flex flex-wrap gap-3 max-sm:[&>button]:w-full">
            <Button onClick={() => dispatch({ type: 'MARK_FILED', at: new Date().toISOString(), referenceNo: reference.trim() || undefined })}>
              <Check size={20} weight="regular" aria-hidden="true" />
              {t('nextSteps.filed')}
            </Button>
            <Button variant="secondary" onClick={() => dispatch({ type: 'BACK_TO_DASHBOARD' })}>
              <FloppyDisk size={20} weight="regular" aria-hidden="true" />
              {t('nextSteps.later')}
            </Button>
          </div>
        </section>
       </div>
      </div>

      {form ? (
        <div className="hidden print:block">
          <PrintSheet form={form} values={session.values} description={state.description} profile={state.profile} />
        </div>
      ) : null}
    </main>
  )
}
