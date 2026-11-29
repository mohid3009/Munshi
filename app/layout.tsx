import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Munshi',
  description:
    'Voice-first form filling for Indian government paperwork. Dictate in your own words; Munshi fills the form.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
