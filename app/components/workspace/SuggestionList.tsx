'use client'

import { Check } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { getForm, textIn } from '@/lib/ai/forms'
import type { Suggestion } from '@/lib/ai/schemas'
import { Button } from '../ui/Button'

interface Props {
  suggestions: Suggestion[]
  onAccept: (formId: string) => void
  onNoneFit: () => void
}

/** Best match first, alternatives below, then "no form fits" (FR-12, FR-14). */
export function SuggestionList({ suggestions, onAccept, onNoneFit }: Props) {
  const { t, settings } = useApp()
  const lang = settings.formLang
  return (
    <section aria-labelledby="suggest-title" className="card">
      <h2 id="suggest-title" className="text-h3 font-semibold">
        {t('workspace.suggestionTitle')}
      </h2>
      <ul className="mt-2 flex flex-col divide-y divide-sand-300">
        {suggestions.map((s, i) => {
          const form = getForm(s.formId)
          if (!form) return null
          return (
            <li key={s.formId} className="flex flex-col gap-2 py-4">
              <p className="text-label font-semibold text-accent-strong">
                {i === 0 ? t('suggest.bestMatch') : t('suggest.alternatives')}
              </p>
              <p lang={lang} className="text-h3 font-semibold">{textIn(form.name, lang)}</p>
              <p className="text-body">
                <span className="font-medium">{t('suggest.reasonLabel')}: </span>
                {s.reason}
              </p>
              <p className="text-label text-charcoal-600">
                {t('suggest.confidenceLabel')}: {Math.round(s.confidence * 100)}%
              </p>
              <Button variant="secondary" onClick={() => onAccept(s.formId)} className="mt-1 w-full sm:w-fit">
                <Check size={20} weight="regular" aria-hidden="true" />
                {t('suggest.accept')}
              </Button>
            </li>
          )
        })}
      </ul>
      <div className="border-t border-sand-300 pt-4">
        <Button variant="ghost" onClick={onNoneFit} className="w-full sm:w-fit">
          {t('suggest.noneFit')}
        </Button>
      </div>
    </section>
  )
}
