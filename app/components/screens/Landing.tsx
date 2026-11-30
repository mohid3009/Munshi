'use client'
// The landing page: floating charcoal bar, hero with the dictation animation, numbers from the
// catalogue, problem to solution, tagline reveal, benefits, how it works (sticky sample panel),
// coverage, accuracy proof, FAQ, closing band and footer (landing-page-design, layout type A).
// Sections alternate sand and charcoal (hero sand, then dark, light, ...); the closing band and footer stay charcoal.
// Hairline rules, flat colour. Reveals run once via a single observer.
import '../../landing.css'
import '../landing/type.css'
import { useRef } from 'react'
import { useApp } from '@/lib/app/AppContext'
import { LandingNav } from '../landing/LandingNav'
import { LandingHero } from '../landing/LandingHero'
import { LandingStats } from '../landing/LandingStats'
import { LandingProblem } from '../landing/LandingProblem'
import { TaglineReveal } from '../landing/TaglineReveal'
import { LandingHow } from '../landing/LandingHow'
import { LandingBenefits } from '../landing/LandingBenefits'
import { LandingCoverage } from '../landing/LandingCoverage'
import { LandingTrust } from '../landing/LandingTrust'
import { LandingFaq } from '../landing/LandingFaq'
import { LandingFooter } from '../landing/LandingFooter'
import { useRevealAll } from '../landing/useReveal'

export function Landing() {
  const { t } = useApp()
  const root = useRef<HTMLDivElement>(null)
  useRevealAll(root)
  return (
    <div ref={root} className="lp flex flex-1 flex-col">
      <LandingNav />
      <main id="main-content" data-screen="landing" className="flex flex-1 flex-col">
        <LandingHero />
        <div data-theme="dark" className="lp-dark lp-band">
          <LandingStats />
        </div>
        <LandingProblem />
        <div data-theme="dark" className="lp-dark">
          <section className="container-page py-16 md:py-24">
            <TaglineReveal lines={[t('landing.tagline.l1'), t('landing.tagline.l2')]} />
          </section>
        </div>
        <LandingBenefits />
        <div data-theme="dark" className="lp-dark">
          <LandingHow />
        </div>
        <LandingCoverage />
        <div data-theme="dark" className="lp-dark">
          <LandingTrust />
        </div>
        <LandingFaq />
      </main>
      <LandingFooter />
    </div>
  )
}
