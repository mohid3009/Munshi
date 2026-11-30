import './backdrop.css'

export type BackdropVariant = 'welcome' | 'home' | 'work' | 'read'

/**
 * App-wide 1-bit dither backdrop for every non-landing screen: an ordered (Bayer 4x4) dot
 * pattern in sand-200 on the sand-50 page, in three nested stepped zones (6.25, 12.5, 25
 * percent coverage) with crisp edges. Static. The variant only changes the zone outlines.
 * Fixed, behind content, inert, hidden in print.
 */
export function AppBackdrop({ variant = 'welcome' }: { variant?: BackdropVariant }) {
  return (
    <div className="app-backdrop" data-variant={variant} aria-hidden="true">
      <span className="bd-z bd-z1" />
      <span className="bd-z bd-z2" />
      <span className="bd-z bd-z3" />
    </div>
  )
}
