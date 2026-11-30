import './calm.css'

/**
 * Calm backdrop for the hero: three large flat shapes in the next sand step that drift
 * very slowly. Flat colour only (no gradient, no blur); transform and opacity only.
 */
export function CalmBackground() {
  return (
    <div className="calm" aria-hidden="true">
      <span className="calm-shape calm-a" />
      <span className="calm-shape calm-b" />
      <span className="calm-shape calm-c" />
    </div>
  )
}
