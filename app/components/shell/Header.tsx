'use client'

import { CaretDown, ListChecks, GearSix, Translate } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { UI_LANGS } from '@/lib/i18n'
import { Logo } from './Logo'

// 48 px square on phones (px, not rem, so 150% text does not balloon the target).
const NAV_BTN =
  'nav-link focus-ring inline-flex h-[48px] min-w-[48px] shrink-0 items-center justify-center gap-2 rounded-lg px-3 text-base font-semibold text-on-navbar transition-[transform,background-color] duration-200 ease-munshi hover:bg-navbar-hover aria-[current=page]:bg-navbar-hover active:scale-[0.98] sm:px-4'

interface Props {
  /** When given, My complaints and Settings appear as compact buttons (icon only on phones). */
  onDashboard?: () => void
  onSettings?: () => void
  /** The dashboard is showing: mark My complaints as the current page. */
  current?: boolean
}

/** Site header: brand, My complaints and Settings, and an always-available language switcher (FR-1). */
export function Header({ onDashboard, onSettings, current }: Props) {
  const { lang, t, dispatch } = useApp()
  return (
    <header className="navbar print:hidden">
      <div className="container-page flex min-h-[72px] items-center justify-between gap-2 py-2">
        <div className="flex min-w-0 items-center gap-3">
          <Logo size={36} onDark />
          <span className={`text-h3 font-semibold tracking-tight ${onDashboard ? 'max-[25rem]:sr-only' : ''}`}>{t('app.name')}</span>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          {onDashboard || onSettings ? (
            <nav className="flex items-center gap-1" aria-label={t('app.name')}>
              {onDashboard ? (
                <button type="button" onClick={onDashboard} aria-current={current ? 'page' : undefined} className={NAV_BTN}>
                  <ListChecks size={24} weight="regular" aria-hidden="true" />
                  <span className="max-sm:sr-only">{t('header.myComplaints')}</span>
                </button>
              ) : null}
              {onSettings ? (
                <button type="button" onClick={onSettings} className={NAV_BTN}>
                  <GearSix size={24} weight="regular" aria-hidden="true" />
                  <span className="max-sm:sr-only">{t('settings.title')}</span>
                </button>
              ) : null}
            </nav>
          ) : null}
          <label className="relative flex h-[48px] items-center rounded-lg border border-navbar-border bg-navbar transition-colors duration-200 ease-munshi hover:border-on-navbar-muted hover:bg-navbar-hover">
            <Translate size={20} weight="regular" aria-hidden="true" className="pointer-events-none absolute start-3" />
            <CaretDown size={16} weight="regular" aria-hidden="true" className="pointer-events-none absolute end-3 text-on-navbar-muted" />
            <span className="sr-only">{t('header.language')}</span>
            <select
              value={lang}
              onChange={(e) => dispatch({ type: 'SET_LANG', uiLang: e.target.value })}
              className="focus-ring -my-px h-[48px] min-w-0 cursor-pointer appearance-none rounded-lg bg-transparent ps-[40px] pe-[36px] text-base font-medium text-on-navbar [&>option]:bg-sand-100 [&>option]:text-charcoal-900"
            >
              {UI_LANGS.map((l) => (
                <option key={l.code} value={l.code} lang={l.code}>
                  {l.native}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </header>
  )
}
