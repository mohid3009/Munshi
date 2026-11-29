/** The Munshi quill mark (brand/munshi-mark.svg), tokens only so it follows dark mode. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" className="shrink-0">
      <path d="M16 3 27 14.5 16 26 5 14.5Z" className="fill-brand" />
      <circle cx="16" cy="14.5" r="2.75" className="fill-saffron" />
      <path d="M16 19v5" className="stroke-saffron" strokeWidth={2.5} strokeLinecap="round" />
      <path d="M6 30.5h20" className="stroke-saffron" strokeWidth={2.5} strokeLinecap="round" />
    </svg>
  )
}
