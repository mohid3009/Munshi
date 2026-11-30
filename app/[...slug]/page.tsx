// Every app URL other than '/' (ADR-018): the server checks only the shape of the path and
// serves the same client shell; complaint ids are resolved in the browser from IndexedDB.
// /privacy, /terms, /api, /opengraph-image and other files win over this catch-all.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { pathToTarget, type RouteTarget } from '@/lib/app/routes'
import en from '@/locales/en.json'
import { AppShell } from '../components/shell/AppShell'

type Props = { params: Promise<{ slug: string[] }> }

async function targetOf(params: Props['params']): Promise<RouteTarget | null> {
  const { slug } = await params
  return pathToTarget('/' + slug.map((s) => encodeURIComponent(s)).join('/'))
}

export function generateStaticParams() {
  return [['language'], ['setup'], ['dashboard'], ['complaints', 'new']].map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const target = await targetOf(params)
  if (!target || target.view === 'landing') return {}
  // Private, per-device screens: not for search engines.
  return { title: en.routes[target.view], robots: { index: false, follow: false } }
}

export default async function Page({ params }: Props) {
  if (!(await targetOf(params))) notFound()
  return <AppShell />
}
