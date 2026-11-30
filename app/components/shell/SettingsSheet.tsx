'use client'

import { useEffect, useRef, useState } from 'react'
import { Check } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { UI_LANGS } from '@/lib/i18n'
import type { AppMode } from '@/lib/state/reducer'
import { mobileLooksValid } from '@/lib/app/dashboardLogic'
import { clearAllSessions, type RetentionDays, type TextSize } from '@/lib/session/store'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Sheet } from '../ui/Sheet'
import { cn } from '../ui/cn'

type RetentionKey = 'forever' | '30' | '90' | '365'

interface Choice<V extends string> {
  value: V
  label: string
}

/** Row of mutually exclusive 48 px buttons. */
function Segmented<V extends string>({
  legend,
  value,
  choices,
  onChange,
}: {
  legend: string
  value: V
  choices: Choice<V>[]
  onChange: (v: V) => void
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-label font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {choices.map((c) => (
          <button
            key={c.value}
            type="button"
            aria-pressed={value === c.value}
            onClick={() => onChange(c.value)}
            className={cn(
              'focus-ring inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-lg border px-4 text-base font-semibold transition-[transform,background-color,border-color] duration-200 ease-munshi active:scale-[0.98]',
              value === c.value
                ? 'border-brand bg-brand text-on-brand hover:border-brand-hover hover:bg-brand-hover'
                : 'border-stone-500 text-charcoal-900 hover:border-charcoal-600 hover:bg-sand-200',
            )}
          >
            {value === c.value ? <Check size={16} weight="regular" aria-hidden="true" /> : null}
            {c.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export interface SettingsSheetProps {
  open: boolean
  onClose: () => void
  /** Called after "delete all complaints" so the app can reset what is on screen. */
  onSessionsCleared?: () => void
}

export function SettingsSheet({ open, onClose, onSessionsCleared }: SettingsSheetProps) {
  const { t, lang, state, settings, updateSettings, dispatch } = useApp()
  const writerMode = state.mode === 'writer'
  const [name, setName] = useState('')
  const [licenceNo, setLicenceNo] = useState('')
  const [district, setDistrict] = useState('')
  const [mobile, setMobile] = useState('')
  const [address, setAddress] = useState('')
  const [saved, setSaved] = useState(false)
  const [confirmAll, setConfirmAll] = useState(false)
  const [cleared, setCleared] = useState(false)
  const deleteRef = useRef<HTMLButtonElement>(null)
  const refocusDelete = useRef(false)

  // After the confirm step closes, focus returns to the "Delete all" trigger.
  useEffect(() => {
    if (!confirmAll && refocusDelete.current) {
      refocusDelete.current = false
      deleteRef.current?.focus()
    }
  }, [confirmAll])

  // Reset the form each time the sheet opens.
  useEffect(() => {
    if (!open) return
    setLicenceNo(settings.writer?.licenceNo ?? '')
    const c = settings.citizenProfile
    setName((writerMode ? settings.writer?.name : c.name) ?? '')
    setDistrict((writerMode ? settings.writer?.district : c.district) ?? '')
    setMobile(c.mobile ?? '')
    setAddress(c.address ?? '')
    setSaved(false)
    setConfirmAll(false)
    setCleared(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on open
  }, [open, state.mode])

  function saveProfile(e: React.FormEvent) {
    e.preventDefault()
    // Written to settings directly: the reducer only accepts SET_PROFILE during setup.
    if (writerMode) updateSettings({ writer: { name: name.trim(), licenceNo: licenceNo.trim(), district: district.trim() } })
    else updateSettings({ citizenProfile: { name: name.trim(), mobile: mobile.trim(), district: district.trim(), address: address.trim() } })
    setSaved(true)
  }

  async function deleteAll() {
    await clearAllSessions()
    refocusDelete.current = true
    setConfirmAll(false)
    setCleared(true)
    onSessionsCleared?.()
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('settings.title')} closeLabel={t('settings.close')}>
      <div className="space-y-8">
        <Segmented
          legend={t('settings.uiLanguage')}
          value={lang}
          choices={UI_LANGS.map((l) => ({ value: l.code, label: l.native }))}
          onChange={(uiLang) => dispatch({ type: 'SET_LANG', uiLang })}
        />
        <Segmented
          legend={t('settings.formLanguage')}
          value={settings.formLang}
          choices={[
            { value: 'hi', label: t('form.formLangHi') },
            { value: 'en', label: t('form.formLangEn') },
            { value: 'ta', label: t('form.formLangTa') },
          ]}
          onChange={(formLang) => updateSettings({ formLang })}
        />
        <Segmented<TextSize>
          legend={t('settings.textSize')}
          value={settings.textSize}
          choices={[
            { value: '100', label: t('settings.text100') },
            { value: '125', label: t('settings.text125') },
            { value: '150', label: t('settings.text150') },
          ]}
          onChange={(textSize) => updateSettings({ textSize })}
        />

        <Segmented<AppMode>
          legend={t('settings.modeSection')}
          value={state.mode}
          choices={[
            { value: 'citizen', label: t('settings.modeCitizen') },
            { value: 'writer', label: t('settings.modeWriter') },
          ]}
          onChange={(mode) => {
            dispatch({ type: 'SET_MODE', mode })
            setSaved(false)
          }}
        />

        <form onSubmit={saveProfile} className="space-y-3">
          <h3 className="text-h3 font-semibold">{writerMode ? t('settings.writerSection') : t('settings.citizenSection')}</h3>
          <Input label={writerMode ? t('setup.writerName') : t('setup.citizenName')} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          {writerMode ? (
            <Input label={t('setup.licenceNo')} value={licenceNo} onChange={(e) => setLicenceNo(e.target.value)} autoComplete="off" spellCheck={false} />
          ) : (
            <Input
              label={t('setup.mobile')}
              hint={t('setup.mobileHint')}
              error={!mobileLooksValid(mobile) ? t('setup.mobileCheck') : undefined}
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
            />
          )}
          <Input label={t('setup.district')} value={district} onChange={(e) => setDistrict(e.target.value)} autoComplete="address-level2" />
          {writerMode ? null : <Input label={t('setup.address')} value={address} onChange={(e) => setAddress(e.target.value)} autoComplete="street-address" />}
          <Button type="submit" variant="secondary">
            {writerMode ? t('settings.saveWriter') : t('settings.saveCitizen')}
          </Button>
          <p role="status" className="text-label text-ok">
            {saved ? t('settings.saved') : ''}
          </p>
        </form>

        <Segmented<RetentionKey>
          legend={t('settings.retention')}
          value={settings.retentionDays === null ? 'forever' : (String(settings.retentionDays) as RetentionKey)}
          choices={[
            { value: 'forever', label: t('settings.retentionForever') },
            { value: '30', label: t('settings.retention30') },
            { value: '90', label: t('settings.retention90') },
            { value: '365', label: t('settings.retention365') },
          ]}
          onChange={(v) => updateSettings({ retentionDays: v === 'forever' ? null : (Number(v) as RetentionDays) })}
        />
        <p className="-mt-6 text-label text-charcoal-600">{t('settings.retentionHint')}</p>

        <div className="space-y-3 border-t border-sand-300 pt-4">
          {confirmAll ? (
            <>
              <p className="text-body">{t('settings.deleteComplaintsConfirm')}</p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void deleteAll()}>{t('settings.deleteAllYes')}</Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    refocusDelete.current = true
                    setConfirmAll(false)
                  }}
                >
                  {t('dashboard.cancel')}
                </Button>
              </div>
            </>
          ) : (
            <Button ref={deleteRef} variant="secondary" onClick={() => setConfirmAll(true)}>
              {t('settings.deleteComplaints')}
            </Button>
          )}
          <p role="status" className="text-label text-ok">
            {cleared ? t('settings.deleteComplaintsDone') : ''}
          </p>
        </div>

        <p className="text-label text-charcoal-600">{t('settings.storageNote')}</p>
      </div>
    </Sheet>
  )
}
