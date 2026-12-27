export type Matrix2 = readonly [
  readonly [number, number],
  readonly [number, number],
]

export interface Svd2 {
  /** Singular values, largest first. */
  readonly s: readonly [number, number]
  /** Right singular vectors (transmit directions), as columns. */
  readonly v: readonly [readonly [number, number], readonly [number, number]]
  /** Left singular vectors (receive directions), as columns. */
  readonly u: readonly [readonly [number, number], readonly [number, number]]
}

function perpendicular(a: readonly [number, number]): [number, number] {
  return [-a[1], a[0]]
}

/** Singular value decomposition of a real 2 x 2 channel. */
export function svd2(h: Matrix2): Svd2 {
  const [[a, b], [c, d]] = h
  const g11 = a * a + c * c
  const g22 = b * b + d * d
  const g12 = a * b + c * d
  const angle = 0.5 * Math.atan2(2 * g12, g11 - g22)
  const v1: [number, number] = [Math.cos(angle), Math.sin(angle)]
  const v2 = perpendicular(v1)
  const apply = (v: readonly [number, number]): [number, number] => [
    a * v[0] + b * v[1],
    c * v[0] + d * v[1],
  ]
  const r1 = apply(v1)
  const r2 = apply(v2)
  const s1 = Math.hypot(...r1)
  const s2 = Math.hypot(...r2)
  const u1: [number, number] = s1 < 1e-12 ? [1, 0] : [r1[0] / s1, r1[1] / s1]
  const u2: [number, number] =
    s2 < 1e-9 ? perpendicular(u1) : [r2[0] / s2, r2[1] / s2]
  return { s: [s1, s2], v: [v1, v2], u: [u1, u2] }
}
