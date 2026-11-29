// Pure: turn stored settings into the reducer events that restore a returning
// user (PRD FR-1, FR-4). uiLang + (writer or a chosen mode) stored => language
// and setup both skipped, landing on the dashboard.
import type { StateEvent } from '../state/reducer'
import type { AppSettings } from '../session/store'
import { UI_LANGS } from '../i18n'

export function hydrationEvents(settings: AppSettings): StateEvent[] {
  // A stored language that is no longer shipped (e.g. 'ur') falls back to the picker.
  const lang = UI_LANGS.find((l) => l.code === settings.uiLang)?.code
  if (!lang) return []
  const events: StateEvent[] = [{ type: 'SET_LANG', uiLang: lang }]
  if (settings.writer) events.push({ type: 'SET_PROFILE', profile: settings.writer })
  if (settings.mode) events.push({ type: 'SET_MODE', mode: settings.mode })
  return events
}
