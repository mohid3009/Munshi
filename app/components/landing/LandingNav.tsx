'use client'
// Floating solid charcoal bar, centred, condensing (scale and lift, transform only) once the page
// scrolls. On phones the toggle opens a full height charcoal panel; its links arrive one after
// another, each rising 24 px while fading in. The toggle's two bars transform between states.
// The single "Start" is the same action as the hero button.
import { useEffect, useState } from 'react'
import { useApp } from '@/lib/app/AppContext'
import { UI_LANGS } from '@/lib/i18n'
import { Logo } from '../shell/Logo'

const SECTIONS = ['how', 'coverage', 'trust', 'questions'] as const

export function LandingNav() {
  const { t, lang, dispatch } = useApp()
  const [open, setOpen] = useState(false)
  const [condensed, setCondensed] = useState(false)
  const [current, setCurrent] = useState<string | null>(null)

  // Smooth anchor scrolling lives only while the landing is mounted.
  useEffect(() => {
    document.documentElement.classList.add('landing-scroll')
    return () => document.documentElement.classList.remove('landing-scroll')
  }, [])

  useEffect(() => {
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setCondensed(window.scrollY > 24))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  // Mark the section being read as the current one.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setCurrent(entry.target.id)
      },
      { rootMargin: '-40% 0px -55% 0px' },
    )
    for (const id of SECTIONS) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const links: ReadonlyArray<{ id: (typeof SECTIONS)[number]; label: string }> = [
    { id: 'how', label: t('landing.nav.how') },
    { id: 'coverage', label: t('landing.nav.coverage') },
    { id: 'trust', label: t('landing.nav.trust') },
    { id: 'questions', label: t('landing.nav.faq') },
  ]

  const start = () => {
    setOpen(false)
    dispatch({ type: 'START' })
  }

  // Menu entrance: items step 60 ms apart, compressed so the whole sequence (240 ms per item) ends by 400 ms.
  const menuItems = links.length + 2
  const step = Math.min(60, Math.floor(160 / (menuItems - 1)))
  const delay = (i: number) => ({ animationDelay: `${i * step}ms` })

  return (
    <>
      <header className="lp-nav" data-condensed={condensed}>
        <div className="lp-nav-bar navbar">
          <a href="#top" className="focus-ring -ms-2 flex min-h-12 items-center gap-3 rounded-xl px-2">
            <Logo size={32} onDark />
            <span className="title-1">{t('app.name')}</span>
          </a>
          <nav aria-label={t('app.name')} className="ms-4 hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                aria-current={current === link.id ? 'true' : undefined}
                className="lp-nav-link body-2 focus-ring"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-2">
            <label className="relative hidden h-12 items-center rounded-xl border border-navbar-border transition-colors duration-300 ease-munshi hover:border-on-navbar-muted sm:flex">
              <span className="sr-only">{t('header.language')}</span>
              <select
                value={lang}
                onChange={(e) => dispatch({ type: 'SET_LANG', uiLang: e.target.value })}
                className="focus-ring body-2 h-12 cursor-pointer appearance-none rounded-xl bg-transparent px-4 text-on-navbar [&>option]:bg-sand-100 [&>option]:text-charcoal-900"
              >
                {UI_LANGS.map((l) => (
                  <option key={l.code} value={l.code} lang={l.code}>
                    {l.native}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" onClick={start} className="lp-btn-sand button-md focus-ring">
              {t('landing.nav.start')}
            </button>
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-controls="lp-menu"
              aria-label={open ? t('settings.close') : t('landing.nav.menu')}
              className="lp-toggle focus-ring inline-flex size-12 items-center justify-center rounded-xl transition-colors duration-300 ease-munshi hover:bg-navbar-hover active:scale-[0.98] md:hidden"
            >
              <span aria-hidden="true" className="relative block h-0.5 w-6">
                <span className="lp-toggle-bar" />
                <span className="lp-toggle-bar" />
              </span>
            </button>
          </div>
        </div>
      </header>

      {open ? (
        <div id="lp-menu" className="lp-menu-panel md:hidden">
          <div className="container-page flex flex-col gap-2 py-8">
            {links.map((link, index) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={() => setOpen(false)}
                className="lp-menu-link heading-5 focus-ring flex min-h-12 items-center border-b border-navbar-border py-3"
                style={delay(index)}
              >
                {link.label}
              </a>
            ))}
            <label className="lp-menu-link mt-4 flex flex-col gap-2" style={delay(links.length)}>
              <span className="body-4 text-on-navbar-muted">{t('header.language')}</span>
              <select
                value={lang}
                onChange={(e) => dispatch({ type: 'SET_LANG', uiLang: e.target.value })}
                className="focus-ring body-2 min-h-12 rounded-xl border border-navbar-border bg-navbar px-4 text-on-navbar"
              >
                {UI_LANGS.map((l) => (
                  <option key={l.code} value={l.code} lang={l.code}>
                    {l.native}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" onClick={start} className="lp-menu-link lp-btn-sand button-md focus-ring mt-4" style={delay(links.length + 1)}>
              {t('landing.hero.ctaLong')}
            </button>
          </div>
        </div>
      ) : null}
    </>
  )
}
