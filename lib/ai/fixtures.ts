// Recorded demo responses (PRD 13) shared by /api/suggest and /api/fill.
// Replayed only when a request sets demo: true; never sent to a provider.
import { normaliseText } from '../checks/heard'
import ramDei from '../../fixtures/sample-ram-dei.json'
import tnElectricity from '../../fixtures/sample-tn-electricity.json'

type Entry = { kind: 'suggest' | 'fill'; match: string; response: unknown }

const ENTRIES: Entry[] = [
  ...(tnElectricity.entries as Entry[]),
  ...(ramDei.entries as Entry[]),
]

/** The Tamil Nadu sample story ('Try the sample'); its replies are in the fixture. */
export const SAMPLE_STORY_TN: string = tnElectricity.story

export function findFixture(kind: Entry['kind'], text: string): unknown | undefined {
  const wanted = normaliseText(text)
  return ENTRIES.find((entry) => entry.kind === kind && wanted.includes(normaliseText(entry.match)))?.response
}
