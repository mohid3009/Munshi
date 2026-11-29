import { chunkDigits } from '@/lib/print/helpers'

/** One bordered cell per digit (FR-28). Decorative boxes; the value is the accessible text. */
export function CharBoxes({ value, length }: { value: string; length?: number }) {
  return (
    <div className="char-boxes" role="text" aria-label={value}>
      {chunkDigits(value, length).map((d, i) => (
        <span key={i} className="char-box" aria-hidden="true">
          {d}
        </span>
      ))}
    </div>
  )
}
