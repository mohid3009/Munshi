// Editorial section header: number, hairline rule, small-caps label, then the title.
export function SectionHead({ num, label }: { num: string; label: string }) {
  return (
    <div className="flex items-center gap-4" data-reveal>
      <span className="eyebrow text-charcoal-900">{num}</span>
      <span aria-hidden="true" className="h-px flex-1 bg-sand-300" />
      <span className="eyebrow">{label}</span>
    </div>
  )
}
