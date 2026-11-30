// Pure helpers for scripts/gen-topo.mjs: seeded noise, marching squares, smoothing.
export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Smooth value-noise field (fbm, 3 octaves), values roughly 0..1. */
export function makeField(cols, rows, seed, freq = 3) {
  const rand = rng(seed)
  const N = 64
  const lat = Array.from({ length: N * N }, () => rand())
  const at = (x, y) => lat[(((y % N) + N) % N) * N + (((x % N) + N) % N)]
  const fade = (t) => t * t * (3 - 2 * t)
  const noise = (x, y) => {
    const x0 = Math.floor(x), y0 = Math.floor(y)
    const u = fade(x - x0), v = fade(y - y0)
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * u
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * u
    return a + (b - a) * v
  }
  const g = []
  for (let j = 0; j < rows; j++) {
    const row = []
    for (let i = 0; i < cols; i++) {
      let v = 0, amp = 0.6, f = freq
      for (let o = 0; o < 3; o++) {
        v += amp * noise((i / cols) * f + o * 7.3, (j / rows) * f + o * 3.1)
        amp *= 0.45
        f *= 2
      }
      row.push(v / 0.8)
    }
    g.push(row)
  }
  return g
}

/** Marching squares: returns line segments [[x1,y1,x2,y2],...] in grid units. */
export function marchingSquares(grid, level) {
  const segs = []
  const rows = grid.length, cols = grid[0].length
  const lerp = (a, b) => (level - a) / (b - a)
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const tl = grid[j][i], tr = grid[j][i + 1], br = grid[j + 1][i + 1], bl = grid[j + 1][i]
      const idx = (tl >= level ? 8 : 0) | (tr >= level ? 4 : 0) | (br >= level ? 2 : 0) | (bl >= level ? 1 : 0)
      if (idx === 0 || idx === 15) continue
      const T = [i + lerp(tl, tr), j], R = [i + 1, j + lerp(tr, br)]
      const B = [i + lerp(bl, br), j + 1], L = [i, j + lerp(tl, bl)]
      const add = (p, q) => segs.push([p[0], p[1], q[0], q[1]])
      switch (idx) {
        case 1: case 14: add(L, B); break
        case 2: case 13: add(B, R); break
        case 3: case 12: add(L, R); break
        case 4: case 11: add(T, R); break
        case 6: case 9: add(T, B); break
        case 7: case 8: add(L, T); break
        case 5: add(L, T); add(B, R); break
        case 10: add(T, R); add(L, B); break
      }
    }
  }
  return segs
}

/** Join segments into polylines by matching endpoints. */
export function joinSegments(segs) {
  const key = (x, y) => `${Math.round(x * 1e4)},${Math.round(y * 1e4)}`
  const ends = new Map()
  segs.forEach((s, n) => {
    for (const k of [key(s[0], s[1]), key(s[2], s[3])]) {
      if (!ends.has(k)) ends.set(k, [])
      ends.get(k).push(n)
    }
  })
  const used = new Set()
  const lines = []
  const next = (k) => (ends.get(k) || []).find((n) => !used.has(n))
  for (let n = 0; n < segs.length; n++) {
    if (used.has(n)) continue
    used.add(n)
    const s = segs[n]
    const pts = [[s[0], s[1]], [s[2], s[3]]]
    for (const dir of [1, 0]) {
      for (;;) {
        const p = dir ? pts[pts.length - 1] : pts[0]
        const m = next(key(p[0], p[1]))
        if (m === undefined) break
        used.add(m)
        const t = segs[m]
        const q = key(t[0], t[1]) === key(p[0], p[1]) ? [t[2], t[3]] : [t[0], t[1]]
        dir ? pts.push(q) : pts.unshift(q)
      }
    }
    lines.push(pts)
  }
  return lines
}

/** Chaikin corner cutting; closed lines stay closed. */
export function chaikin(pts, rounds = 2) {
  let p = pts
  const closed = p.length > 3 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1]
  for (let r = 0; r < rounds; r++) {
    const out = closed ? [] : [p[0]]
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b] = [p[i], p[i + 1]]
      out.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]])
      out.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]])
    }
    if (closed) out.push(out[0])
    else out.push(p[p.length - 1])
    p = out
  }
  return p
}

/** Drop points closer than minDist to the last kept point (keeps the end). */
export function simplify(pts, minDist) {
  const out = [pts[0]]
  for (let i = 1; i < pts.length - 1; i++) {
    const l = out[out.length - 1]
    if (Math.hypot(pts[i][0] - l[0], pts[i][1] - l[1]) >= minDist) out.push(pts[i])
  }
  out.push(pts[pts.length - 1])
  return out
}

/** SVG path data for polylines, scaled by `scale`, 1 decimal. */
export function toPath(lines, scale) {
  const f = (n) => (Math.round(n * scale)).toString()
  return lines
    .map((pts) => 'M' + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L'))
    .join('')
}

export function contourPath(grid, levels, scale, { minPoints = 10, round = 1, minDist = 0.7 } = {}) {
  const lines = []
  for (const lv of levels) {
    for (const l of joinSegments(marchingSquares(grid, lv))) {
      if (l.length < minPoints) continue
      lines.push(simplify(chaikin(l, round), minDist))
    }
  }
  return toPath(lines, scale)
}
