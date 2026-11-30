import { textIn, type FormDef, type FormLang } from '@/lib/ai/forms'
import type { WriterProfile } from '@/lib/state/reducer'

export interface ChecklistLabels {
  documents: string
  noDocuments: string
  submitTo: string
  writer: string
  licence: string
  district: string
  seal: string
  declaration: string
}

/** Page two: documents, where to submit, writer details and seal box (FR-29). */
export function ChecklistPage({
  form,
  lang,
  profile,
  labels,
}: {
  form: FormDef
  lang: FormLang
  profile: WriterProfile | null
  labels: ChecklistLabels
}) {
  const docs = form.documents ?? []
  return (
    <section className="print-page" data-page="2">
      <h2 className="print-title">{textIn(form.name, lang)}</h2>

      <div className="print-section">
        <h3>{labels.documents}</h3>
        {docs.length ? (
          <ul className="print-list">
            {docs.map((d, i) => (
              <li key={i}>{textIn(d, lang)}</li>
            ))}
          </ul>
        ) : (
          <p className="print-meta">{labels.noDocuments}</p>
        )}
      </div>

      {form.submitTo ? (
        <div className="print-section">
          <h3>{labels.submitTo}</h3>
          <p>{textIn(form.submitTo, lang)}</p>
        </div>
      ) : null}

      <div className="print-section">
        <h3>{labels.writer}</h3>
        <div className="print-row">
          <div className="print-label">{labels.writer}</div>
          <div className="print-value">{profile?.name}</div>
        </div>
        <div className="print-row">
          <div className="print-label">{labels.licence}</div>
          <div className="print-value">{profile?.licenceNo}</div>
        </div>
        <div className="print-row">
          <div className="print-label">{labels.district}</div>
          <div className="print-value">{profile?.district}</div>
        </div>
        <div className="print-seal">{labels.seal}</div>
        <p className="print-meta">{labels.declaration}</p>
      </div>
    </section>
  )
}
