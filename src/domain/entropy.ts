import { bisect, plogp, sum } from './math.ts'

export type Pmf = ReadonlyArray<number>
/** joint[i][j] = Pr(X = i, Y = j) */
export type Joint = ReadonlyArray<ReadonlyArray<number>>

export function normalise(weights: ReadonlyArray<number>): Array<number> {
  const total = sum(weights)
  return total <= 0
    ? weights.map(() => 1 / weights.length)
    : weights.map((w) => w / total)
}

export function entropy(p: Pmf): number {
  return sum(p.map(plogp))
}

/** Sum of p log(1/q): infinite when q misses a symbol that p uses. */
export function crossEntropy(p: Pmf, q: Pmf): number {
  return sum(
    p.map((pi, i) => {
      const qi = q[i] ?? 0
      return pi <= 0 ? 0 : qi <= 0 ? Infinity : -pi * Math.log2(qi)
    }),
  )
}

export function divergence(p: Pmf, q: Pmf): number {
  return crossEntropy(p, q) - entropy(p)
}

export interface JointEntropies {
  readonly px: Array<number>
  readonly py: Array<number>
  readonly hx: number
  readonly hy: number
  readonly hxy: number
  readonly hyGivenX: number
  readonly hxGivenY: number
  readonly mi: number
}

export function jointEntropies(joint: Joint): JointEntropies {
  const px = joint.map((row) => sum(row))
  const width = joint[0]?.length ?? 0
  const py = Array.from({ length: width }, (_, j) =>
    sum(joint.map((row) => row[j] ?? 0)),
  )
  const hx = entropy(px)
  const hy = entropy(py)
  const hxy = entropy(joint.flat())
  return {
    px,
    py,
    hx,
    hy,
    hxy,
    hyGivenX: hxy - hx,
    hxGivenY: hxy - hy,
    mi: hx + hy - hxy,
  }
}

export function softmax(z: ReadonlyArray<number>, beta: number): Array<number> {
  const top = Math.max(...z.map((x) => beta * x))
  return normalise(z.map((x) => Math.exp(beta * x - top)))
}

/** Maximum-entropy pmf over the values z whose mean equals mu. */
export function maxEntropyWithMean(
  z: ReadonlyArray<number>,
  mu: number,
): { readonly beta: number; readonly p: Array<number> } {
  const mean = (beta: number) =>
    sum(softmax(z, beta).map((p, i) => p * (z[i] ?? 0)))
  const beta = bisect((b) => mean(b) - mu, -40, 40)
  return { beta, p: softmax(z, beta) }
}
