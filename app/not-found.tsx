'use client'
// Branded 404: sand page, the Munshi mark, one sentence and one way home. Next adds noindex.
import './landing.css'
import './components/landing/type.css'
import Link from 'next/link'
import { useApp } from '@/lib/app/AppContext'
import { Logo } from './components/shell/Logo'
import { AppBackdrop } from './components/shell/AppBackdrop'

export default function NotFound() {
  const { t } = useApp()
  return (
    <>
      <AppBackdrop variant="welcome" />
      <main id="main-content" className="container-page flex min-h-dvh flex-col justify-center py-16">
        <div className="panel mx-auto flex w-full max-w-xl flex-col items-start gap-6">
          <Logo size={48} />
          <h1 className="heading-2">{t('notFound.title')}</h1>
          <p className="body-7 text-charcoal-600">{t('notFound.text')}</p>
          <Link href="/" className="lp-btn button-md focus-ring">
            {t('notFound.home')}
          </Link>
        </div>
      </main>
    </>
  )
}
