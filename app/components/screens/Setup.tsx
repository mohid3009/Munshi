'use client'

import { useState } from 'react'
import { User, UsersThree } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { useApp } from '@/lib/app/AppContext'
import { mobileLooksValid } from '@/lib/app/dashboardLogic'
import type { StringKey } from '@/lib/i18n'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { PageTitle } from '../shell/PageTitle'

const FORM_LANGS = [
  { code: 'hi', label: 'form.formLangHi' },
  { code: 'en', label: 'form.formLangEn' },
  { code: 'ta', label: 'form.formLangTa' },
] as const

type Step = 'mode' | 'citizen' | 'writer'

/** First launch after the language: who is using Munshi, then optional details kept on this device. */
export function Setup() {
  const [step, setStep] = useState<Step>('mode')
  return step === 'mode' ? <ModeStep onPick={setStep} /> : <DetailsStep step={step} onBack={() => setStep('mode')} />
}

function ModeStep({ onPick }: { onPick: (s: 'citizen' | 'writer') => void }) {
  const { t } = useApp()
  const choices: { step: 'citizen' | 'writer'; icon: Icon; label: StringKey; hint: StringKey }[] = [
    { step: 'citizen', icon: User, label: 'setup.modeCitizen', hint: 'setup.modeCitizenHint' },
    { step: 'writer', icon: UsersThree, label: 'setup.modeWriter', hint: 'setup.modeWriterHint' },
  ]
  return (
    <main id="main-content" data-screen="setup" className="container-page flex flex-1 flex-col justify-center py-8 md:py-12">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-8">
        <PageTitle title={t('setup.modeTitle')} intro={t('setup.modeIntro')} />
        <ul className="flex flex-col gap-3">
          {choices.map(({ step, icon: ChoiceIcon, label, hint }) => (
            <li key={step}>
              <button
                type="button"
                onClick={() => onPick(step)}
                className="focus-ring flex min-h-[48px] w-full items-start gap-4 rounded-2xl border border-stone-500 bg-sand-100 p-4 text-start transition-[transform,background-color,border-color] duration-200 ease-munshi hover:border-charcoal-600 hover:bg-sand-200 active:scale-[0.99] sm:p-6"
              >
                <ChoiceIcon size={28} weight="regular" aria-hidden="true" className="mt-0.5 shrink-0 text-brand" />
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="break-words text-h3 font-semibold">{t(label)}</span>
                  <span className="break-words text-body text-charcoal-600">{t(hint)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}

function DetailsStep({ step, onBack }: { step: 'citizen' | 'writer'; onBack: () => void }) {
  const { t, state, dispatch, settings, updateSettings } = useApp()
  const w = state.profile ?? settings.writer
  const c = settings.citizenProfile
  const [name, setName] = useState(step === 'writer' ? (w?.name ?? '') : (c.name ?? ''))
  const [licenceNo, setLicenceNo] = useState(w?.licenceNo ?? '')
  const [district, setDistrict] = useState(step === 'writer' ? (w?.district ?? '') : (c.district ?? ''))
  const [mobile, setMobile] = useState(c.mobile ?? '')
  const [address, setAddress] = useState(c.address ?? '')
  const [tried, setTried] = useState(false)
  const [mobileWarned, setMobileWarned] = useState(false)

  const err = (v: string) => (tried && v.trim() === '' ? t('setup.required') : undefined)
  const mobileBad = !mobileLooksValid(mobile)

  function submitCitizen(e: React.FormEvent) {
    e.preventDefault()
    // Gentle check: warn once, then let the person continue anyway.
    if (mobileBad && !mobileWarned) {
      setMobileWarned(true)
      return
    }
    updateSettings({
      citizenProfile: { name: name.trim(), mobile: mobile.trim(), district: district.trim(), address: address.trim() },
    })
    dispatch({ type: 'SET_MODE', mode: 'citizen' })
  }

  function finishWriter(profile: { name: string; licenceNo: string; district: string }) {
    // SET_PROFILE ends setup; SET_MODE then records the mode (and persists it, so setup is skipped next time).
    dispatch({ type: 'SET_PROFILE', profile })
    dispatch({ type: 'SET_MODE', mode: 'writer' })
  }

  function submitWriter(e: React.FormEvent) {
    e.preventDefault()
    setTried(true)
    if ([name, licenceNo, district].some((v) => v.trim() === '')) return
    finishWriter({ name: name.trim(), licenceNo: licenceNo.trim(), district: district.trim() })
  }

  return (
    <main id="main-content" data-screen="setup" className="container-page flex-1 py-8 md:py-12">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-8">
        {step === 'citizen' ? (
          <PageTitle title={t('setup.citizenTitle')} intro={t('setup.citizenIntro')} />
        ) : (
          <PageTitle title={t('setup.title')} intro={t('setup.intro')} />
        )}

        <form onSubmit={step === 'citizen' ? submitCitizen : submitWriter} noValidate className="panel flex flex-col gap-6">
          <div className="flex flex-col gap-4">
            {step === 'citizen' ? (
              <>
                <Input label={t('setup.citizenName')} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                <Input
                  label={t('setup.mobile')}
                  hint={t('setup.mobileHint')}
                  error={mobileWarned && mobileBad ? t('setup.mobileCheck') : undefined}
                  value={mobile}
                  onChange={(e) => {
                    setMobile(e.target.value)
                    setMobileWarned(false)
                  }}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                />
                <Input label={t('setup.district')} value={district} onChange={(e) => setDistrict(e.target.value)} autoComplete="address-level2" />
                <Input label={t('setup.address')} value={address} onChange={(e) => setAddress(e.target.value)} autoComplete="street-address" />
              </>
            ) : (
              <>
                <Input label={t('setup.writerName')} required value={name} onChange={(e) => setName(e.target.value)} error={err(name)} autoComplete="name" />
                <Input
                  label={t('setup.licenceNo')}
                  required
                  value={licenceNo}
                  onChange={(e) => setLicenceNo(e.target.value)}
                  error={err(licenceNo)}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                />
                <Input label={t('setup.district')} required value={district} onChange={(e) => setDistrict(e.target.value)} error={err(district)} autoComplete="address-level2" />
              </>
            )}
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-label font-semibold">{t('form.formLanguage')}</legend>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-2">
              {FORM_LANGS.map((f) => (
                <Button
                  key={f.code}
                  variant={settings.formLang === f.code ? 'primary' : 'secondary'}
                  aria-pressed={settings.formLang === f.code}
                  onClick={() => updateSettings({ formLang: f.code })}
                >
                  {t(f.label)}
                </Button>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col gap-2">
            <Button type="submit" block>
              {step === 'citizen' ? t('setup.continue') : t('setup.save')}
            </Button>
            <Button
              variant="ghost"
              block
              onClick={() => (step === 'citizen' ? dispatch({ type: 'SET_MODE', mode: 'citizen' }) : finishWriter({ name: '', licenceNo: '', district: '' }))}
            >
              {step === 'citizen' ? t('setup.skip') : t('setup.later')}
            </Button>
            <Button variant="ghost" block onClick={onBack}>
              {t('setup.changeMode')}
            </Button>
          </div>
        </form>
      </div>
    </main>
  )
}
