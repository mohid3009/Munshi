'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/app/components/ui/Button'
import { Input } from '@/app/components/ui/Input'
import { Chip } from '@/app/components/ui/Chip'
import { Banner } from '@/app/components/ui/Banner'
import { Sheet } from '@/app/components/ui/Sheet'
import { cn } from '@/app/components/ui/cn'
import { Logo } from '@/app/components/shell/Logo'
import { PageTitle } from '@/app/components/shell/PageTitle'
import { Check, ClockCounterClockwise } from '@phosphor-icons/react'

type Theme = 'light' | 'dark'
type TextSize = '100' | '125' | '150'

const SURFACES = [
  { token: 'sand-50', className: 'bg-sand-50' },
  { token: 'sand-100', className: 'bg-sand-100' },
  { token: 'sand-200', className: 'bg-sand-200' },
  { token: 'sand-300', className: 'bg-sand-300' },
  { token: 'stone-500', className: 'bg-stone-500' },
  { token: 'paper', className: 'bg-paper' },
]

const TEXT = [
  { token: 'charcoal-900', className: 'bg-charcoal-900' },
  { token: 'charcoal-800', className: 'bg-charcoal-800' },
  { token: 'charcoal-600', className: 'bg-charcoal-600' },
]

const STATUS = [
  { token: 'ok', className: 'bg-ok' },
  { token: 'ok-soft', className: 'bg-ok-soft' },
  { token: 'unsure', className: 'bg-unsure' },
  { token: 'unsure-soft', className: 'bg-unsure-soft' },
  { token: 'missing', className: 'bg-missing' },
  { token: 'missing-soft', className: 'bg-missing-soft' },
]

const BRAND = [
  { token: 'brand', className: 'bg-brand' },
  { token: 'brand-hover', className: 'bg-brand-hover' },
  { token: 'on-brand', className: 'bg-on-brand' },
  { token: 'navbar', className: 'bg-navbar' },
  { token: 'on-navbar', className: 'bg-on-navbar' },
  { token: 'accent', className: 'bg-accent' },
  { token: 'focus', className: 'bg-focus' },
]

const TERTIARY = [
  { token: 'tertiary', className: 'bg-tertiary' },
  { token: 'tertiary-strong', className: 'bg-tertiary-strong' },
  { token: 'tertiary-soft', className: 'bg-tertiary-soft' },
  { token: 'on-tertiary', className: 'bg-on-tertiary' },
]

const TYPE = [
  { token: 'text-display', sample: 'Form filling, by voice', className: 'text-display font-semibold' },
  { token: 'text-h1', sample: 'Form filling, by voice', className: 'text-h1 font-semibold' },
  { token: 'text-h2', sample: 'Form filling, by voice', className: 'text-h2 font-semibold' },
  { token: 'text-h3', sample: 'Form filling, by voice', className: 'text-h3 font-semibold' },
  { token: 'text-body-lg', sample: 'Body large, 18 px, for the story box.', className: 'text-body-lg' },
  { token: 'text-body', sample: 'Body, 16 px minimum, used for field values and replies.', className: 'text-body' },
  { token: 'text-label', sample: 'Label, 14 px, for field names and hints.', className: 'text-label' },
  { token: 'text-meta', sample: 'Meta, 12 px, for timestamps only.', className: 'text-meta text-charcoal-600' },
]

const SPACING = [4, 8, 12, 16, 24, 32, 48, 64]

function Section({
  title,
  note,
  children,
}: {
  title: string
  note?: string
  children: React.ReactNode
}) {
  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-h2 font-semibold">{title}</h2>
        {note ? <p className="text-label text-charcoal-600">{note}</p> : null}
      </div>
      {children}
    </section>
  )
}

function Swatches({
  label,
  items,
}: {
  label: string
  items: { token: string; className: string }[]
}) {
  return (
    <div className="space-y-2">
      <h3 className="text-label font-medium text-charcoal-600">{label}</h3>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {items.map((item) => (
          <li
            key={item.token}
            className="overflow-hidden rounded-lg border border-sand-300"
          >
            <div className={cn('h-16 w-full', item.className)} />
            <p className="bg-sand-100 px-2 py-1.5 text-meta text-charcoal-600">
              {item.token}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function GalleryPage() {
  const [theme, setTheme] = useState<Theme>('light')
  const [textSize, setTextSize] = useState<TextSize>('100')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [replay, setReplay] = useState(0)

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
      root.dataset.theme = 'dark'
    } else {
      root.classList.remove('dark')
      root.dataset.theme = 'light'
    }
  }, [theme])

  useEffect(() => {
    document.documentElement.dataset.text = textSize
  }, [textSize])

  return (
    <main id="main-content" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="space-y-4 pb-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-label font-medium text-accent-strong">Munshi</p>
            <h1 className="text-h1 font-semibold">Design gallery</h1>
            <p className="text-body text-charcoal-600">
              Check at 360, 768 and 1280 px, in light and dark, LTR.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={theme === 'light' ? 'primary' : 'secondary'}
              onClick={() => setTheme('light')}
            >
              Light
            </Button>
            <Button
              variant={theme === 'dark' ? 'primary' : 'secondary'}
              onClick={() => setTheme('dark')}
            >
              Dark
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-label text-charcoal-600">Text size</span>
          {(['100', '125', '150'] as const).map((size) => (
            <Button
              key={size}
              variant={textSize === size ? 'primary' : 'secondary'}
              onClick={() => setTextSize(size)}
            >
              {size}%
            </Button>
          ))}
        </div>
      </header>

      <div className="space-y-12">
        <Section
          title="Brand"
          note="Charcoal nib with sand vent and stroke (swapped on the navbar). Flat, two colours, follows the theme."
        >
          <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-sand-300 bg-sand-100 p-6">
            <Logo size={48} />
            <span className="flex items-center gap-3">
              <Logo size={36} />
              <span className="text-h3 font-semibold">Munshi</span>
            </span>
            <PageTitle title="Page title with charcoal rule" intro="One line of context under the heading." />
          </div>
        </Section>

        <Section title="Colour tokens" note="Paper and ink. A separate dark palette, not an inversion. No gradients.">
          <div className="space-y-4">
            <Swatches label="Surfaces" items={SURFACES} />
            <Swatches label="Text and action" items={TEXT} />
            <Swatches label="Status" items={STATUS} />
            <Swatches label="Brand, navbar and focus" items={BRAND} />
            <Swatches label="Tertiary accent (follows the theme toggle)" items={TERTIARY} />
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3 rounded-2xl border border-sand-300 bg-sand-100 p-6">
                <p className="text-label font-semibold text-charcoal-600">Roles, current theme</p>
                <a href="#top" className="focus-ring inline-flex min-h-12 items-center text-body font-semibold text-tertiary underline underline-offset-4 hover:text-tertiary-strong">
                  Official source link
                </a>
                <Chip status="accent">In progress or Sample</Chip>
                <div aria-hidden="true" className="h-2 overflow-hidden rounded-lg bg-sand-300">
                  <div className="h-full w-2/3 rounded-lg bg-tertiary" />
                </div>
                <p className="eyebrow text-tertiary">01 The problem</p>
              </div>
              <div data-theme="dark" className="space-y-3 rounded-2xl border border-sand-300 bg-sand-50 p-6 text-charcoal-900">
                <p className="text-label font-semibold text-charcoal-600">Roles, dark surface</p>
                <a href="#top" className="focus-ring inline-flex min-h-12 items-center text-body font-semibold text-tertiary underline underline-offset-4 hover:text-tertiary-strong">
                  Official source link
                </a>
                <Chip status="accent">In progress or Sample</Chip>
                <div aria-hidden="true" className="h-2 overflow-hidden rounded-lg bg-sand-300">
                  <div className="h-full w-2/3 rounded-lg bg-tertiary" />
                </div>
                <p className="eyebrow text-tertiary">01 The problem</p>
              </div>
            </div>
          </div>
        </Section>

        <Section title="Type" note="Manrope, maximum weight 600, no italics.">
          <ul className="space-y-3 rounded-2xl border border-sand-300 bg-sand-100 p-6">
            {TYPE.map((item) => (
              <li key={item.token} className="space-y-1">
                <p className="text-meta text-charcoal-600">{item.token}</p>
                <p className={item.className}>{item.sample}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          title="Scripts"
          note="Devanagari and Tamil. Latin digits stay in Manrope."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div
              lang="hi"
              className="rounded-2xl border border-sand-300 bg-sand-100 p-6 font-script-devanagari"
            >
              <p className="text-body-lg">
                नमस्ते। मैं आपका मुंशी हूँ। अपनी बात अपने शब्दों में बोलिए, मैं फ़ॉर्म भर दूँगा।
              </p>
              <p className="text-label text-charcoal-600">Devanagari · Noto Sans Devanagari</p>
            </div>
            <div
              lang="ta"
              className="rounded-2xl border border-sand-300 bg-sand-100 p-6 font-script-tamil"
            >
              <p className="text-body-lg">
                வணக்கம். நான் உங்கள் முன்ஷி. உங்கள் வார்த்தைகளில் சொல்லுங்கள், படிவத்தை நிரப்புகிறேன்.
              </p>
              <p className="text-label text-charcoal-600">Tamil · Noto Sans Tamil</p>
            </div>
            <div className="rounded-2xl border border-sand-300 bg-sand-100 p-6">
              <p className="text-body-lg">Pension ID 4821-9930, village Baraura, district Lucknow.</p>
              <p className="text-label text-charcoal-600">Mixed Latin and digits · Manrope</p>
            </div>
          </div>
        </Section>

        <Section title="Spacing" note="Only 4, 8, 12, 16, 24, 32, 48, 64 px. Cards padded 24 px.">
          <ul className="space-y-2 rounded-2xl border border-sand-300 bg-sand-100 p-6">
            {SPACING.map((step) => (
              <li key={step} className="flex items-center gap-3">
                <span className="w-10 text-meta text-charcoal-600">{step}</span>
                <span
                  className="h-3 rounded-lg bg-accent"
                  style={{ width: `${step}px` }}
                />
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Buttons" note="Minimum height 48 px, active scale 0.98, 2 px focus ring.">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sand-300 bg-sand-100 p-6">
            <Button>Primary action</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button loading>Working</Button>
            <Button disabled>Disabled</Button>
          </div>
        </Section>

        <Section title="Inputs" note="Label always visible, 3:1 border, error text plus border.">
          <div className="grid gap-6 rounded-2xl border border-sand-300 bg-sand-100 p-6 md:grid-cols-2">
            <Input
              label="Applicant name"
              placeholder="As printed on Aadhaar"
              required
            />
            <Input
              label="Mobile number"
              hint="10 digits, no country code"
              inputMode="numeric"
              placeholder="9876543210"
            />
            <Input
              label="Pension ID"
              error="This field is required before printing"
              required
            />
            <Input label="Village" defaultValue="Baraura" />
          </div>
        </Section>

        <Section title="Chips" note="Icon and text together. Never colour alone.">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sand-300 bg-sand-100 p-6">
            <Chip status="ok">Confirmed</Chip>
            <Chip status="unsure">Please check</Chip>
            <Chip status="missing">Missing</Chip>
            <Chip status="neutral">Not asked</Chip>
          </div>
        </Section>

        <Section title="Banners" note="Error is assertive; the rest are polite.">
          <div className="space-y-3">
            <Banner tone="info" title="Munshi is ready">
              Speak when you see the microphone active.
            </Banner>
            <Banner tone="success" title="Form saved">
              You can print it from the preview screen.
            </Banner>
            <Banner tone="error" title="Could not reach the server">
              Your words are kept on this device. Try again in a moment.
            </Banner>
            <Banner tone="offline" title="You are offline">
              The form still works. Requests will be sent when the connection returns.
            </Banner>
          </div>
        </Section>

        <Section title="Sheet" note="Bottom sheet under 768 px, side panel above.">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sand-300 bg-sand-100 p-6">
            <Button onClick={() => setSheetOpen(true)}>Open sheet</Button>
          </div>
          <Sheet
            open={sheetOpen}
            onClose={() => setSheetOpen(false)}
            title="Correct a field"
            description="Say the correction, or type it here."
            closeLabel="Close"
            footer={
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => setSheetOpen(false)}>Save correction</Button>
                <Button variant="secondary" onClick={() => setSheetOpen(false)}>
                  Cancel
                </Button>
              </div>
            }
          >
            <div className="space-y-4">
              <Input label="Field" defaultValue="Pension ID" readOnly />
              <Input label="Correct value" placeholder="Enter the value" />
            </div>
          </Sheet>
        </Section>

        <Section title="Chat" note="Munshi on the start side, the writer on the end side. Bubbles enter with fade and 8 px rise.">
          <div className="flex flex-col gap-3 rounded-2xl border border-sand-300 bg-sand-100 p-6">
            <div className="flex items-start gap-3">
              <span aria-hidden="true" className="mt-1 inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-sand-300 bg-sand-100">
                <Logo size={22} />
              </span>
              <p className="min-w-0 break-words rounded-2xl rounded-ss-sm border border-sand-300 bg-sand-100 px-4 py-3 text-body-lg">
                Type or paste what the villager told you. I will pick the form and fill it in.
              </p>
            </div>
            <div className="flex justify-end ps-12">
              <p className="min-w-0 break-words rounded-2xl rounded-se-sm border border-brand bg-brand px-4 py-3 text-body-lg text-on-brand">
                Ram Devi, husband Shyam Lal, village Sarai. Her pension stopped four months ago.
              </p>
            </div>
          </div>
        </Section>

        <Section title="Empty and loading" note="A composed sentence plus the next step. Skeleton pulses by opacity only, and only while busy.">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="flex flex-col items-start gap-3 rounded-2xl border border-sand-300 bg-sand-100 p-6">
              <span aria-hidden="true" className="inline-flex size-12 items-center justify-center rounded-lg border border-sand-300 bg-sand-100 text-brand">
                <ClockCounterClockwise size={24} weight="regular" />
              </span>
              <p className="text-h3 font-semibold">No sessions yet</p>
              <p className="text-body text-charcoal-600">Sessions you start today appear here. They are removed after 24 hours.</p>
            </div>
            <div aria-hidden="true" className="flex flex-col gap-4 rounded-2xl border border-sand-300 bg-sand-100 p-6">
              {['w-1/3', 'w-2/3', 'w-1/2'].map((w) => (
                <div key={w} className="flex flex-col gap-2">
                  <span className="skeleton block h-3 w-1/4" data-busy="true" />
                  <span className={`skeleton block h-5 ${w}`} data-busy="true" />
                </div>
              ))}
            </div>
          </div>
        </Section>

        <Section title="Motion" note="Replay to see each entrance. Under prefers-reduced-motion every one becomes a 200 ms fade.">
          <div className="flex flex-col gap-4 rounded-2xl border border-sand-300 bg-sand-100 p-6">
            <Button variant="secondary" className="w-fit" onClick={() => setReplay((n) => n + 1)}>
              Replay
            </Button>
            <div key={replay} className="flex flex-wrap items-center gap-4">
              <span className="animate-screen-in rounded-lg border border-sand-300 px-3 py-2 text-label">screen-in 400</span>
              <span className="animate-msg-in rounded-lg border border-sand-300 px-3 py-2 text-label">msg-in 400</span>
              <span className="animate-tick inline-flex items-center gap-1 text-label text-ok">
                <Check size={16} weight="regular" aria-hidden="true" /> tick 300
              </span>
              <span className="animate-settle rounded-lg border border-brand bg-paper px-2 py-0.5 text-label font-semibold text-brand">settle 500</span>
              <span className="animate-rule-in h-1 w-12 rounded-lg bg-charcoal-900" />
            </div>
          </div>
        </Section>

        <Section
          title="Workspace layout"
          note="Two columns at 768 px and above, stacked below. 24 px card padding, 32 px gap."
        >
          <div className="grid gap-8 md:grid-cols-2">
            <div className="space-y-4 rounded-2xl border border-sand-300 bg-sand-100 p-6">
              <h3 className="text-h3 font-semibold">Conversation</h3>
              <p className="text-body">
                Munshi reply line, story box, reply history and correction box.
              </p>
              <div className="space-y-3">
                <p className="text-body">“My pension stopped in June.”</p>
                <Chip status="unsure">Please check the date</Chip>
              </div>
            </div>
            <div className="space-y-4 rounded-2xl border border-sand-300 bg-sand-100 p-6">
              <h3 className="text-h3 font-semibold">Form</h3>
              <p className="text-body">Sections, field rows and status badges.</p>
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-label font-medium">Applicant name</span>
                  <Chip status="ok">Confirmed</Chip>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-label font-medium">Pension ID</span>
                  <Chip status="missing">Missing</Chip>
                </div>
              </div>
            </div>
          </div>
        </Section>
      </div>
    </main>
  )
}
