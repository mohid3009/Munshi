'use client'

import { useApp } from '@/lib/app/AppContext'
import type { HistoryItem } from '@/lib/app/useWorkspace'

/** Conversation so far, newest first. The live announcement is MunshiLine, so this list is silent. */
export function ReplyHistory({ items }: { items: HistoryItem[] }) {
  const { t } = useApp()
  if (items.length === 0) return null
  return (
    <section aria-labelledby="history-title" className="card">
      <h2 id="history-title" className="text-h3 font-semibold">
        {t('workspace.historyTitle')}
      </h2>
      <ul className="mt-3 flex flex-col divide-y divide-sand-300">
        {[...items].reverse().map((item) => (
          <li key={item.id} className="py-3">
            <p className="text-label font-medium text-charcoal-600">
              {item.who === 'munshi' ? t('workspace.munshiTitle') : t('workspace.you')}
            </p>
            <p className="break-words text-body">{item.text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
