'use client'

import { Banner } from '../ui/Banner'
import { useApp } from '@/lib/app/AppContext'

export function OfflineBanner() {
  const { state, t } = useApp()
  if (!state.offline) return null
  return (
    <div className="container-page pt-4">
      <Banner tone="offline">{t('errors.offline')}</Banner>
    </div>
  )
}
