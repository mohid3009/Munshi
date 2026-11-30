import { describe, expect, it } from 'vitest'
import { makeField, marchingSquares, contourPath } from '../scripts/lib/topo.mjs'
import { TOPO_PATHS } from '../app/components/landing/topoPaths'

describe('topo generator', () => {
  it('marching squares crosses a known 2x2 grid once', () => {
    const segs = marchingSquares([[0, 1], [0, 1]], 0.5)
    expect(segs).toEqual([[0.5, 0, 0.5, 1]])
  })
  it('is deterministic for a fixed seed and differs across seeds', () => {
    const a = contourPath(makeField(32, 20, 7, 3), [0.5], 10)
    expect(contourPath(makeField(32, 20, 7, 3), [0.5], 10)).toBe(a)
    expect(contourPath(makeField(32, 20, 8, 3), [0.5], 10)).not.toBe(a)
    expect(a.startsWith('M')).toBe(true)
  })
  it('keeps committed output under 60 KB', () => {
    expect(TOPO_PATHS.length).toBe(3)
    expect(TOPO_PATHS.join('').length).toBeLessThan(60_000)
  })
})
