import type { Metadata } from 'next'
import { LegalPage } from '../components/legal/LegalPage'

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What Munshi keeps on your device, what it sends to a free AI service, and what it never does.',
  alternates: { canonical: '/privacy' },
}

export default function Page() {
  return <LegalPage kind="privacy" />
}
