import { argmax, binomial, clamp, F, log2, Q } from './math.ts'
import { makeRng } from './rng.ts'

/** Majority-vote error of an odd repetition code over a BSC. */
export function repetitionError(p: number, n: number): number {
  let total = 0
  for (let k = (n + 1) / 2; k <= n; k += 1) {
    total += binomial(n, k, p)
  }
  return total
}

export function bscCapacity(p: number): number {
  return 1 - F(p)
}

/** Variance of the information density of a BSC, in bits squared. */
export function bscDispersion(p: number): number {
  return p <= 0 || p >= 1 ? 0 : p * (1 - p) * log2((1 - p) / p) ** 2
}

/**
 * Block error probability of the best code of length n and rate R on a BSC,
 * from the normal approximation of finite-blocklength theory.
 */
export function bestBlockError(p: number, n: number, rate: number): number {
  const v = bscDispersion(p)
  const margin = n * (bscCapacity(p) - rate) + 0.5 * log2(n)
  if (v === 0) {
    return margin >= 0 ? 0 : 1
  }
  return clamp(Q(margin / Math.sqrt(n * v)), 0, 1)
}

/** Largest rate that meets a block error target at length n. */
export function rateAtError(p: number, n: number, qInverse: number): number {
  return Math.max(
    0,
    bscCapacity(p) -
      Math.sqrt(bscDispersion(p) / n) * qInverse +
      (0.5 * log2(n)) / n,
  )
}

/** Gallager's function for a BSC with uniform inputs, in bits. */
export function gallagerE0(p: number, rho: number): number {
  const s = 1 / (1 + rho)
  return rho - (1 + rho) * log2(p ** s + (1 - p) ** s)
}

/** Random-coding exponent: Pe <= 2^(-n E(R)). */
export function randomCodingExponent(p: number, rate: number): number {
  if (rate >= bscCapacity(p)) {
    return 0
  }
  const rho = argmax((r) => gallagerE0(p, r) - r * rate, 0, 1)
  return Math.max(0, gallagerE0(p, rho) - rho * rate)
}

/** Smallest bit error rate allowed at rate R over a channel of capacity C. */
export function fanoBitErrorFloor(rate: number, capacity: number): number {
  if (rate <= capacity) {
    return 0
  }
  const target = 1 - capacity / rate
  let lo = 0
  let hi = 0.5
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2
    if (F(mid) < target) {
      lo = mid
    } else {
      hi = mid
    }
  }
  return (lo + hi) / 2
}

/** Independent block outcomes, true meaning the block was lost. */
export function simulateBlocks(
  error: number,
  count: number,
  seed: number,
): Array<boolean> {
  const rng = makeRng(seed)
  return Array.from({ length: count }, () => rng.uniform() < error)
}
