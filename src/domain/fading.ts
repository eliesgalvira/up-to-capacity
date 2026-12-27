import { argmax, bisect, integrate, log2, logFactorial, sum } from './math.ts'
import { makeRng } from './rng.ts'

/** Density of the sum of K independent unit-mean exponentials. */
export function gammaPdf(x: number, k: number): number {
  if (x <= 0) {
    return x === 0 && k === 1 ? 1 : 0
  }
  return Math.exp((k - 1) * Math.log(x) - x - logFactorial(k - 1))
}

/** Pr(sum of K unit exponentials < x). Stable for tiny x and for large K. */
export function gammaCdf(x: number, k: number): number {
  if (x <= 0) {
    return 0
  }
  if (x < k) {
    let term = Math.exp(k * Math.log(x) - x - logFactorial(k))
    let total = 0
    for (let i = k; i < k + 2000 && term > total * 1e-16; i += 1) {
      total += term
      term *= x / (i + 1)
    }
    return total
  }
  let term = Math.exp((k - 1) * Math.log(x) - x - logFactorial(k - 1))
  let tail = 0
  for (let i = k - 1; i >= 0; i -= 1) {
    tail += term
    term *= i / x
  }
  return 1 - tail
}

export function gammaInv(p: number, k: number): number {
  const top = k + 12 * Math.sqrt(k) + 40
  return Math.exp(
    bisect((lx) => gammaCdf(Math.exp(lx), k) - p, -40, Math.log(top)),
  )
}

/** Outage of rate R when the channel energy is a K-branch Rayleigh sum. */
export function outage(rate: number, snr: number, k = 1): number {
  return gammaCdf((2 ** rate - 1) / snr, k)
}

export function outageCapacity(eps: number, snr: number, k = 1): number {
  return log2(1 + gammaInv(eps, k) * snr)
}

/** Best rate of a retransmitting link: maximise (1 - Pout(R)) R. */
export function bestGoodput(
  snr: number,
  k = 1,
): { readonly rate: number; readonly goodput: number } {
  const goodput = (r: number) => (1 - outage(r, snr, k)) * r
  const rate = argmax(goodput, 0, log2(1 + snr * (k + 6 * Math.sqrt(k) + 8)))
  return { rate, goodput: goodput(rate) }
}

/** Selection of the best of K branches. */
export function selectionCdf(x: number, k: number): number {
  return x <= 0 ? 0 : (-Math.expm1(-x)) ** k
}

export function selectionPdf(x: number, k: number): number {
  return x < 0 ? 0 : k * (-Math.expm1(-x)) ** (k - 1) * Math.exp(-x)
}

export function harmonic(k: number): number {
  return sum(Array.from({ length: k }, (_, i) => 1 / (i + 1)))
}

function reach(k: number): number {
  return k + 12 * Math.sqrt(k) + 40
}

/** Mean of g(energy) for a density, with resolution pushed towards zero. */
function average(
  g: (x: number) => number,
  pdf: (x: number) => number,
  top: number,
): number {
  return integrate(
    (t) => {
      const x = t * t
      return g(x) * pdf(x) * 2 * t
    },
    0,
    Math.sqrt(top),
    1200,
  )
}

/** E[log2(1 + energy * snr)] for a K-branch Rayleigh sum. */
export function ergodic(snr: number, k = 1): number {
  return average(
    (x) => log2(1 + snr * x),
    (x) => gammaPdf(x, k),
    reach(k),
  )
}

/** Rate of perfect channel inversion: zero for a single Rayleigh branch. */
export function zeroOutage(snr: number, k: number): number {
  return k <= 1 ? 0 : log2(1 + (k - 1) * snr)
}

export interface TimeWaterFill {
  /** Water level with noise power 1. No power is sent below energy 1/level. */
  readonly level: number
  readonly capacity: number
  readonly silent: number
}

/** Water-filling over a fading density with average power `snr`. */
export function waterfillFading(
  snr: number,
  pdf: (x: number) => number,
  cdf: (x: number) => number,
  top: number,
): TimeWaterFill {
  const power = (level: number) =>
    integrate(
      (t) => {
        const x = t * t
        return Math.max(0, level - 1 / x) * pdf(x) * 2 * t
      },
      Math.sqrt(1 / level),
      Math.sqrt(top),
      600,
    )
  const logLevel = bisect(
    (u) => power(Math.exp(u)) - snr,
    Math.log(1.02 / top),
    Math.log(snr + top),
    60,
  )
  const level = Math.exp(logLevel)
  const capacity = integrate(
    (t) => {
      const x = t * t
      return Math.max(0, log2(level * x)) * pdf(x) * 2 * t
    },
    Math.sqrt(1 / level),
    Math.sqrt(top),
    600,
  )
  return { level, capacity, silent: cdf(1 / level) }
}

export function waterfillRayleigh(snr: number, k = 1): TimeWaterFill {
  return waterfillFading(
    snr,
    (x) => gammaPdf(x, k),
    (x) => gammaCdf(x, k),
    reach(k),
  )
}

/** Water-filling over the best of K users, total average power `snr`. */
export function waterfillBestUser(snr: number, k: number): TimeWaterFill {
  return waterfillFading(
    snr,
    (x) => selectionPdf(x, k),
    (x) => selectionCdf(x, k),
    Math.log(k) + 40,
  )
}

/** Finite list of channel states with probabilities, power averaged in time. */
export interface State {
  readonly gain: number
  readonly prob: number
}

export interface StatePolicies {
  readonly awgn: number
  readonly noCsit: number
  readonly inversion: number
  readonly waterfilling: number
  readonly level: number
  readonly powers: Array<number>
}

export function statePolicies(
  states: ReadonlyArray<State>,
  snr: number,
): StatePolicies {
  const mean = sum(states.map((s) => s.prob * s.gain))
  const inverseMean = sum(
    states.map((s) =>
      s.prob === 0 ? 0 : s.gain <= 0 ? Infinity : s.prob / s.gain,
    ),
  )
  const sorted = states
    .filter((s) => s.gain > 0 && s.prob > 0)
    .sort((a, b) => b.gain - a.gain)
  let level = 0
  for (let k = 1; k <= sorted.length; k += 1) {
    const used = sorted.slice(0, k)
    const candidate =
      (snr + sum(used.map((s) => s.prob / s.gain))) /
      sum(used.map((s) => s.prob))
    if (candidate > 1 / (sorted[k - 1]?.gain ?? 0)) {
      level = candidate
    }
  }
  const powers = states.map((s) =>
    s.gain <= 0 ? 0 : Math.max(0, level - 1 / s.gain),
  )
  return {
    awgn: log2(1 + mean * snr),
    noCsit: sum(states.map((s) => s.prob * log2(1 + s.gain * snr))),
    inversion: log2(1 + snr / inverseMean),
    waterfilling: sum(
      states.map((s, i) => s.prob * log2(1 + s.gain * (powers[i] ?? 0))),
    ),
    level,
    powers,
  }
}

export interface Path {
  readonly delay: number
  readonly amplitude: number
  readonly phase: number
}

/** |H(f)|^2 of a set of paths. Delay times frequency must be unitless. */
export function pathGain(paths: ReadonlyArray<Path>, f: number): number {
  const re = sum(
    paths.map(
      (p) => p.amplitude * Math.cos(p.phase - 2 * Math.PI * f * p.delay),
    ),
  )
  const im = sum(
    paths.map(
      (p) => p.amplitude * Math.sin(p.phase - 2 * Math.PI * f * p.delay),
    ),
  )
  return re * re + im * im
}

/**
 * Energy of a Rayleigh channel over time as a sum of `waves` arriving from
 * all directions. `cycles` is the number of Doppler periods in the window.
 */
export function fadingTrace(
  points: number,
  cycles: number,
  seed: number,
  waves = 24,
): Array<number> {
  const rng = makeRng(seed)
  const rays = Array.from({ length: waves }, () => ({
    doppler: Math.cos(2 * Math.PI * rng.uniform()),
    phase: 2 * Math.PI * rng.uniform(),
  }))
  return Array.from({ length: points }, (_, i) => {
    const t = (i / points) * cycles
    let re = 0
    let im = 0
    for (const ray of rays) {
      const a = 2 * Math.PI * ray.doppler * t + ray.phase
      re += Math.cos(a)
      im += Math.sin(a)
    }
    return (re * re + im * im) / waves
  })
}
