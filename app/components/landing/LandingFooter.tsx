'use client'
// Closing charcoal band (the one action again) and the footer. Both use the navbar tokens.
import Link from 'next/link'
import { ArrowRight } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { Logo } from '../shell/Logo'

export function LandingFooter() {
  const { t, dispatch } = useApp()
  const links = [
    { href: '#how', label: t('landing.nav.how') },
    { href: '#coverage', label: t('landing.nav.coverage') },
    { href: '#trust', label: t('landing.nav.trust') },
    { href: '#questions', label: t('landing.nav.faq') },
  ]
  const legal = [
    { href: '/privacy', label: t('landing.footer.privacy') },
    { href: '/terms', label: t('landing.footer.terms') },
  ]
  return (
    <div className="navbar mt-8 border-b-0 md:mt-12">
      <section className="container-page grid items-center gap-8 py-12 md:py-16 lg:grid-cols-12" data-reveal>
        <div className="flex flex-col gap-4 lg:col-span-8">
          <h2 className="heading-3 text-on-navbar">{t('landing.cta.title')}</h2>
          <p className="body-7 text-on-navbar-muted">{t('landing.cta.text')}</p>
        </div>
        <div className="lg:col-span-4 lg:justify-self-end">
          <button type="button" onClick={() => dispatch({ type: 'START' })} className="lp-btn-sand button-lg group focus-ring max-sm:w-full">
            {t('landing.hero.ctaLong')}
            <ArrowRight size={20} weight="regular" aria-hidden="true" className="lp-arrow rtl:rotate-180" />
          </button>
        </div>
      </section>
      <footer className="border-t border-navbar-border">
        <div className="container-page grid gap-8 py-8 md:grid-cols-12 md:gap-8">
          <div className="flex items-start gap-3 md:col-span-5">
            <Logo size={32} onDark />
            <div className="flex flex-col gap-1">
              <span className="title-1">{t('app.name')}</span>
              <span className="body-3 text-on-navbar-muted">{t('landing.footer.line')}</span>
            </div>
          </div>
          <nav aria-label={t('app.name')} className="flex flex-col md:col-span-3">
            {links.map((l) => (
              <a key={l.href} href={l.href} className="focus-ring inline-flex min-h-12 items-center rounded-lg body-1 text-on-navbar-muted transition-colors duration-300 ease-munshi hover:text-on-navbar">
                {l.label}
              </a>
            ))}
            {legal.map((l) => (
              <Link key={l.href} href={l.href} className="focus-ring inline-flex min-h-12 items-center rounded-lg body-1 text-on-navbar-muted transition-colors duration-300 ease-munshi hover:text-on-navbar">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="flex flex-col gap-2 body-3 text-on-navbar-muted md:col-span-4">
            <p>{t('landing.footer.notGov')}</p>
            <p>{t('landing.privacy')}</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
