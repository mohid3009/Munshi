/** Screen heading: a charcoal rule, the h1, and one line of context. The rule is the brand's page marker. */
export function PageTitle({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="flex flex-col gap-3">
      <span aria-hidden="true" className="animate-rule-in h-1 w-12 rounded-lg bg-charcoal-900" />
      <h1 tabIndex={-1} className="text-h1 font-semibold">{title}</h1>
      {intro ? <p className="text-body-lg text-charcoal-600">{intro}</p> : null}
    </div>
  )
}
