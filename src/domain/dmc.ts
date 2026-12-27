import { entropy, jointEntropies } from './entropy.ts'
import type { JointEntropies } from './entropy.ts'
import { F, log2, sum } from './math.ts'

/** Rows are inputs: w[x][y] = Pr(Y = y | X = x). */
export type Channel = ReadonlyArray<ReadonlyArray<number>>

export function bsc(p: number): Channel {
  return [
    [1 - p, p],
    [p, 1 - p],
  ]
}

/** Outputs are 0, erasure, 1. */
export function bec(p: number): Channel {
  return [
    [1 - p, p, 0],
    [0, p, 1 - p],
  ]
}

/** Input 0 always arrives; input 1 falls to 0 with probability p. */
export function zChannel(p: number): Channel {
  return [
    [1, 0],
    [p, 1 - p],
  ]
}

/** Each of n letters stays or moves to the next one with probability p. */
export function typewriter(n: number, p: number): Channel {
  return Array.from({ length: n }, (_, x) =>
    Array.from({ length: n }, (_, y) =>
      y === x ? 1 - p : y === (x + 1) % n ? p : 0,
    ),
  )
}

export function channelEntropies(
  w: Channel,
  input: ReadonlyArray<number>,
): JointEntropies {
  return jointEntropies(w.map((row, x) => row.map((v) => v * (input[x] ?? 0))))
}

export function mutualInformation(
  w: Channel,
  input: ReadonlyArray<number>,
): number {
  return channelEntropies(w, input).mi
}

export interface Capacity {
  readonly capacity: number
  readonly input: Array<number>
}

/** Blahut-Arimoto iteration, stopped when its bounds agree to 1e-9. */
export function blahutArimoto(w: Channel): Capacity {
  let input = w.map(() => 1 / w.length)
  let capacity = 0
  for (let step = 0; step < 5000; step += 1) {
    const outputs = (w[0] ?? []).map((_, y) =>
      sum(w.map((row, x) => (row[y] ?? 0) * (input[x] ?? 0))),
    )
    const d = w.map((row) =>
      sum(row.map((v, y) => (v <= 0 ? 0 : v * log2(v / (outputs[y] ?? 1))))),
    )
    const weights = input.map((q, x) => q * 2 ** (d[x] ?? 0))
    const total = sum(weights)
    capacity = log2(total)
    input = weights.map((v) => v / total)
    if (Math.max(...d) - capacity < 1e-9) {
      break
    }
  }
  return { capacity, input }
}

/** Closed form for the Z-channel: capacity and best share of the noisy input. */
export function zCapacity(p: number): {
  readonly capacity: number
  readonly noisyShare: number
} {
  if (p >= 1) {
    return { capacity: 0, noisyShare: 1 / Math.E }
  }
  const capacity = log2(1 + (1 - p) * p ** (p / (1 - p)))
  const noisyShare = 1 / ((1 - p) * (1 + 2 ** (F(p) / (1 - p))))
  return { capacity, noisyShare }
}

/** First a, then b. */
export function cascade(a: Channel, b: Channel): Channel {
  const width = b[0]?.length ?? 0
  return a.map((row) =>
    Array.from({ length: width }, (_, z) =>
      sum(row.map((v, y) => v * (b[y]?.[z] ?? 0))),
    ),
  )
}

/** Flip probability of n identical BSC hops in a row. */
export function cascadeFlip(p: number, hops: number): number {
  return (1 - (1 - 2 * p) ** hops) / 2
}

/** True when rows are permutations of each other and so are columns. */
export function isSymmetric(w: Channel): boolean {
  const key = (v: ReadonlyArray<number>) =>
    [...v]
      .sort((a, b) => a - b)
      .map((x) => x.toFixed(9))
      .join()
  const columns = (w[0] ?? []).map((_, y) => w.map((row) => row[y] ?? 0))
  return new Set(w.map(key)).size === 1 && new Set(columns.map(key)).size === 1
}

export function symmetricCapacity(w: Channel): number {
  return log2(w[0]?.length ?? 1) - entropy(w[0] ?? [])
}

/** Capacity when a switch picks channel 1 or 2 and the receiver sees which. */
export function sumChannelCapacity(c1: number, c2: number): number {
  return log2(2 ** c1 + 2 ** c2)
}
