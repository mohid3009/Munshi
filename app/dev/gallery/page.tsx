'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/app/components/ui/Button'
import { Input } from '@/app/components/ui/Input'
import { Chip } from '@/app/components/ui/Chip'
import { Banner } from '@/app/components/ui/Banner'
import { Sheet } from '@/app/components/ui/Sheet'
import { cn } from '@/app/components/ui/cn'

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
  { token: 'accent', className: 'bg-accent' },
  { token: 'accent-strong', className: 'bg-accent-strong' },
  { token: 'focus', className: 'bg-focus' },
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
              Check at 360, 768 and 1280 px, in light and dark, LTR and RTL.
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
          note="Nib and stroke. Charcoal-900 with accent 5D917D, flat, two colours."
        >
          <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-sand-300 bg-sand-100 p-6">
            {/* Inlined copies of brand/munshi-mark.svg and brand/munshi-logo.svg
                (the files themselves live outside public/, so they are not URL-served). */}
            <svg
              viewBox="0 0 32 32"
              width={48}
              height={48}
              role="img"
              aria-label="Munshi mark"
            >
              <path d="M16 3 27 14.5 16 26 5 14.5Z" fill="#1F1F1F" />
              <circle cx="16" cy="14.5" r="2.75" fill="#5D917D" />
              <path d="M16 19v5" stroke="#5D917D" strokeWidth={2.5} strokeLinecap="round" />
              <path d="M6 30.5h20" stroke="#5D917D" strokeWidth={2.5} strokeLinecap="round" />
            </svg>
            <svg
              viewBox="0 0 168 40"
              width={168}
              height={40}
              role="img"
              aria-label="Munshi"
            >
              <path d="M20 6.5 30 17 20 27.5 10 17Z" fill="#1F1F1F" />
              <circle cx="20" cy="17" r="2.4" fill="#5D917D" />
              <path d="M20 21v4.5" stroke="#5D917D" strokeWidth={2.2} strokeLinecap="round" />
              <path d="M11 33h18" stroke="#5D917D" strokeWidth={2.2} strokeLinecap="round" />
              <text
                x="42"
                y="27"
                fontFamily="Manrope, ui-sans-serif, system-ui, sans-serif"
                fontSize={21}
                fontWeight={600}
                letterSpacing={-0.2}
                fill="#1F1F1F"
              >
                Munshi
              </text>
            </svg>
          </div>
        </Section>

        <Section title="Colour tokens" note="Surfaces invert in dark mode. No gradients.">
          <div className="space-y-4">
            <Swatches label="Surfaces" items={SURFACES} />
            <Swatches label="Text and action" items={TEXT} />
            <Swatches label="Status" items={STATUS} />
            <Swatches label="Brand" items={BRAND} />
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
          note="Devanagari, Nastaliq Urdu (RTL) and Tamil. Latin digits stay in Manrope."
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
              lang="ur"
              dir="rtl"
              className="rounded-2xl border border-sand-300 bg-sand-100 p-6 text-end font-script-urdu"
            >
              <p className="text-body-lg">
                اسلام علیکم۔ میں آپ کا منشی ہوں۔ اپنی بات اپنے الفاظ میں بولیں، میں فارم بھر دوں گا۔
              </p>
              <p className="text-label text-charcoal-600">Urdu · Noto Nastaliq Urdu</p>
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
