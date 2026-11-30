import type { Metadata } from 'next'
import { LegalPage } from '../components/legal/LegalPage'

export const metadata: Metadata = {
  title: 'Terms',
  description: 'What Munshi is and is not: a free helper, not a government service, and not legal advice.',
  alternates: { canonical: '/terms' },
}

export default function Page() {
  return <LegalPage kind="terms" />
}
