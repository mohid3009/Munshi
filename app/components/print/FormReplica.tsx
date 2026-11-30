import { fieldLabel, formFields, textIn, type FormDef, type FormField, type FormLang } from '@/lib/ai/forms'
import { fieldText, isUnconfirmed, selectedOption, type Values } from '@/lib/print/helpers'
import { CharBoxes } from './CharBoxes'
import { ChoiceBoxes } from './ChoiceBoxes'

export interface ReplicaProps {
  form: FormDef
  lang: FormLang
  values: Values
  description: string | null
  /** Screen-only mark labels (never printed). */
  unsureLabel: string
  missingLabel: string
}

function Row({ field, p }: { field: FormField; p: ReplicaProps }) {
  const text = fieldText(p.form, field, p.values, p.description)
  const wide = field.type === 'longtext'
  const mark = isUnconfirmed(p.values[field.key])
    ? { label: p.unsureLabel, missing: false }
    : field.required && text === ''
      ? { label: p.missingLabel, missing: true }
      : null

  let body: React.ReactNode
  if (field.type === 'digits') body = <CharBoxes value={text} length={field.length} />
  else if (field.type === 'choice')
    body = <ChoiceBoxes field={field} selected={selectedOption(field, p.values)} lang={p.lang} />
  else if (wide) body = <div className="print-box-long">{text}</div>
  else body = <div className="print-value">{text}</div>

  return (
    <div className={wide ? 'print-row is-wide' : 'print-row'}>
      <div className="print-label">
        {fieldLabel(field, p.lang)}
        {field.required ? ' *' : ''}
        {mark ? (
          <span className={mark.missing ? 'screen-mark is-missing' : 'screen-mark'}>{mark.label}</span>
        ) : null}
      </div>
      <div>{body}</div>
    </div>
  )
}

/** Page one: same sections, labels and order as the form definition (FR-28, FR-31). */
export function FormReplica(p: ReplicaProps) {
  const { form, lang } = p
  // The fallback letter has blocks, not sections: render them as one untitled section.
  const sections = form.sections ?? [{ title: form.name, fields: formFields(form) }]
  return (
    <section className="print-page" data-page="1">
      <h2 className="print-title">{textIn(form.name, lang)}</h2>
      {sections.map((s, i) => (
        <div key={i} className="print-section">
          {form.sections ? <h3>{textIn(s.title, lang)}</h3> : null}
          {s.fields.map((f) => (
            <Row key={f.key} field={f} p={p} />
          ))}
        </div>
      ))}
    </section>
  )
}
