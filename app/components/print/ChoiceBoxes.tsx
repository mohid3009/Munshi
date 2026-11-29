import type { FormField, FormLang } from '@/lib/ai/forms'

/** All options with a box; the selected one carries a cross (FR-28). */
export function ChoiceBoxes({ field, selected, lang }: { field: FormField; selected: string; lang: FormLang }) {
  return (
    <div className="choice-list">
      {(field.options ?? []).map((o) => (
        <span key={o.value} className="choice-item">
          <span className="choice-box" aria-hidden="true">
            {o.value === selected ? '✕' : ''}
          </span>
          <span aria-checked={o.value === selected} role="checkbox">
            {o.label[lang] || o.label.hi}
          </span>
        </span>
      ))}
    </div>
  )
}
