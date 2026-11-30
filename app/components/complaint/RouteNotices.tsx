'use client'

import { ArrowSquareOut } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import type { ComplaintRoute } from '@/lib/complaints'
import { Banner } from '../ui/Banner'

/** External link that opens in a new tab. The app it leaves keeps the session. */
export function ExternalLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  const { t } = useApp()
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`focus-ring inline-flex min-h-12 items-center gap-1.5 rounded-lg font-semibold text-tertiary underline underline-offset-4 hover:text-tertiary-strong ${className ?? ''}`}
    >
      {children}
      <ArrowSquareOut size={16} weight="regular" aria-hidden="true" className="shrink-0" />
      <span className="sr-only">{t('checklist.opensNewTab')}</span>
    </a>
  )
}

/** The same new-tab link, drawn as a secondary button. */
export function LinkButton({ href, children }: { href: string; children: React.ReactNode }) {
  const { t } = useApp()
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="focus-ring inline-flex min-h-12 items-center gap-2 rounded-lg border border-stone-500 px-4 text-base font-semibold transition-colors duration-200 ease-munshi hover:border-charcoal-600 hover:bg-sand-200"
    >
      {children}
      <ArrowSquareOut size={20} weight="regular" aria-hidden="true" className="shrink-0" />
      <span className="sr-only">{t('checklist.opensNewTab')}</span>
    </a>
  )
}

/** The calm "not verified" line and the "translation not reviewed" note shared by the route screens. */
export function RouteNotices({ route, generalGuidance = false }: { route: ComplaintRoute; generalGuidance?: boolean }) {
  const { t, lang } = useApp()
  return (
    <>
      {route.source.verified ? null : (
        <Banner tone="info">
          {t('checklist.unverified')}{' '}
          <ExternalLink href={route.source.url}>{t('checklist.officialPage')}</ExternalLink>
        </Banner>
      )}
      {lang !== 'en' && (!route.translationReviewed || generalGuidance) ? (
        <p className="text-label text-charcoal-600">{t('checklist.translationUnreviewed')}</p>
      ) : null}
    </>
  )
}
