import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { AppProvider } from '@/lib/app/AppContext'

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

const tamil = localFont({
  src: './fonts/noto-sans-tamil.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-tamil',
  preload: false,
  adjustFontFallback: false,
})

const TITLE = 'Munshi: find the right office for your complaint in Tamil Nadu'
const DESCRIPTION =
  'Describe a problem in English, Hindi or Tamil. Munshi shows the office that handles it and what to bring. Free, no account.'

// metadataBase turns the relative canonical and og:image URLs into absolute ones. Set
// NEXT_PUBLIC_SITE_URL where the site is hosted; the default is the local dev address.
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: { default: TITLE, template: '%s | Munshi' },
  description: DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: 'Munshi', title: TITLE, description: DESCRIPTION, url: '/' },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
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
      className={`${latin.variable} ${devanagari.variable} ${tamil.variable}`}
    >
      <body className="min-h-dvh bg-sand-50 font-sans text-charcoal-900 antialiased">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  )
}
