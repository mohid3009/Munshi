import { describe, expect, it } from 'vitest'

// Smoke test only: proves `npm test` (vitest run) is wired up.
// Real coverage arrives with WP3 (verification core) and WP4 (form schema).
describe('smoke', () => {
  it('runs the test runner', () => {
    expect(1 + 1).toBe(2)
  })
})
