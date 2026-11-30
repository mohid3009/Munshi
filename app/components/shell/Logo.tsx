/** The Munshi quill mark (brand/munshi-mark.svg), tokens only so it follows dark mode. */
export function Logo({ size = 32, onDark = false }: { size?: number; onDark?: boolean }) {
  // Two flat colours: the nib in ink, the vent and strokes in the surface colour.
  // onDark is for the charcoal navbar, where the two swap.
  const nib = onDark ? 'fill-on-navbar' : 'fill-brand'
  const detail = onDark ? 'fill-navbar' : 'fill-on-brand'
  const stroke = onDark ? 'stroke-on-navbar' : 'stroke-brand'
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" className="shrink-0">
      <path d="M16 3 27 14.5 16 26 5 14.5Z" className={nib} />
      <circle cx="16" cy="14.5" r="2.75" className={detail} />
      <path d="M16 19v5" className={onDark ? 'stroke-navbar' : 'stroke-on-brand'} strokeWidth={2.5} strokeLinecap="round" />
      <path d="M6 30.5h20" className={stroke} strokeWidth={2.5} strokeLinecap="round" />
    </svg>
  )
}
