import { describe, expect, it } from 'vitest'
import { buildFlowExamples, FLOW_SENTENCES } from '../app/components/landing/flowExamples'

// The hero animation's result rows come from the real ranker; this guards that each made up
// sample sentence still lands on the route it is meant to show.
describe('landing hero examples', () => {
  const examples = buildFlowExamples('en')

  it('matches every sample sentence to a route', () => {
    expect(examples).toHaveLength(FLOW_SENTENCES.length)
    for (const example of examples) expect(example.matched.length).toBeGreaterThan(0)
  })

  it('shows electricity, ration and water in that order', () => {
    expect(examples.map((e) => e.routeId)).toEqual([
      'tn_electricity_minnagam',
      'tn_ration_pds',
      'chennai_metrowater_complaint',
    ])
  })
})
