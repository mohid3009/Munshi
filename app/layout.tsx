import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'

/*
 * Self-hosted variable faces (app/fonts/*.woff2), committed so the Docker build
 * works offline. No request leaves the browser for a font.
 */
const latin = localFont({
  src: './fonts/manrope-latin.woff2',
  weight: '200 800',
  style: 'normal',
  display: 'swap',
  variable: '--font-latin',
  preload: true,
  fallback: ['system-ui', 'Segoe UI', 'sans-serif'],
})

const devanagari = localFont({
  src: './fonts/noto-sans-devanagari.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-devanagari',
  preload: false,
  adjustFontFallback: false,
})

const urdu = localFont({
  src: './fonts/noto-nastaliq-urdu.woff2',
  weight: '400 700',
  style: 'normal',
  display: 'swap',
  variable: '--font-urdu',
  preload: false,
  adjustFontFallback: false,
})

const tamil = localFont({
  src: './fonts/noto-sans-tamil.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-tamil',
  preload: false,
  adjustFontFallback: false,
})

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
    <html
      lang="en"
      data-text="100"
      className={`${latin.variable} ${devanagari.variable} ${urdu.variable} ${tamil.variable}`}
    >
      <body className="min-h-dvh bg-sand-50 font-sans text-charcoal-900 antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  )
}
