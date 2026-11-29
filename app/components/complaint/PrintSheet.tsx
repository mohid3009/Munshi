'use client'

import { useApp } from '@/lib/app/AppContext'
import type { FormDef } from '@/lib/ai/forms'
import type { FieldValue } from '@/lib/checks/merge'
import { getStrings, t as translate, type StringKey } from '@/lib/i18n'
import type { WriterProfile } from '@/lib/state/reducer'
import { ChecklistPage } from '../print/ChecklistPage'
import { FormReplica } from '../print/FormReplica'
import '../../print.css'

/** The printable form sheet and its documents page, in the form language. Shared by Preview and Next steps. */
export function PrintSheet({
  form,
  values,
  description,
  profile,
}: {
  form: FormDef
  values: Record<string, FieldValue>
  description: string | null
  profile: WriterProfile | null
}) {
  const { t, settings } = useApp()
  const lang = settings.formLang
  const strings = getStrings(lang)
  const tf = (key: StringKey) => translate(strings, key)
  return (
    <div className="print-root" lang={lang}>
      <FormReplica
        form={form}
        lang={lang}
        values={values}
        description={description}
        unsureLabel={t('form.statusUnsure')}
        missingLabel={t('form.statusMissing')}
      />
      <ChecklistPage
        form={form}
        lang={lang}
        profile={profile}
        labels={{
          documents: tf('preview.documents'),
          noDocuments: tf('preview.noDocuments'),
          submitTo: tf('preview.submitTo'),
          writer: tf('preview.writer'),
          licence: tf('preview.licence'),
          district: tf('preview.district'),
          seal: tf('preview.seal'),
          declaration: tf('preview.declaration'),
        }}
      />
    </div>
  )
}
