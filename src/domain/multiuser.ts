import {
  ergodic,
  fadingTrace,
  waterfillBestUser,
  type TimeWaterFill,
} from './fading.ts'
import { argmax, bisect, log2, sum } from './math.ts'

export interface RatePair {
  readonly r1: number
  readonly r2: number
}

export interface UplinkRegion {
  readonly r1Max: number
  readonly r2Max: number
  readonly sum: number
  /** Largest rate that both users can have at once. */
  readonly symmetric: number
  /** User 2 decoded first, so user 1 sees no interference. */
  readonly a: RatePair
  /** User 1 decoded first, so user 2 sees no interference. */
  readonly b: RatePair
  /** Both users treated as noise to each other. */
  readonly c: RatePair
}

/** Two-user uplink with received SNRs s1 and s2. */
export function uplinkRegion(s1: number, s2: number): UplinkRegion {
  const r1Max = log2(1 + s1)
  const r2Max = log2(1 + s2)
  const total = log2(1 + s1 + s2)
  const r1Min = log2(1 + s1 / (1 + s2))
  const r2Min = log2(1 + s2 / (1 + s1))
  return {
    r1Max,
    r2Max,
    sum: total,
    symmetric: Math.min(r1Max, r2Max, total / 2),
    a: { r1: r1Max, r2: r2Min },
    b: { r1: r1Min, r2: r2Max },
    c: { r1: r1Min, r2: r2Min },
  }
}

export function insideUplink(region: UplinkRegion, point: RatePair): boolean {
  const slack = 1e-9
  return (
    point.r1 <= region.r1Max + slack &&
    point.r2 <= region.r2Max + slack &&
    point.r1 + point.r2 <= region.sum + slack
  )
}

/** FDMA with a share of the band for user 1 and its full power inside it. */
export function uplinkFdma(s1: number, s2: number, share: number): RatePair {
  return {
    r1: share <= 0 ? 0 : share * log2(1 + s1 / share),
    r2: share >= 1 ? 0 : (1 - share) * log2(1 + s2 / (1 - share)),
  }
}

/** User 1 splits its power: share beta decoded first, the rest last. */
export function rateSplit(
  s1: number,
  s2: number,
  beta: number,
): RatePair & { readonly first: number; readonly last: number } {
  const first = log2(1 + (beta * s1) / (1 + (1 - beta) * s1 + s2))
  const r2 = log2(1 + s2 / (1 + (1 - beta) * s1))
  const last = log2(1 + (1 - beta) * s1)
  return { r1: first + last, r2, first, last }
}

/** Sum rate of K equal users that treat each other as noise. */
export function cdmaSum(snr: number, users: number): number {
  return users * log2(1 + snr / ((users - 1) * snr + 1))
}

export function sicSum(snr: number, users: number): number {
  return log2(1 + users * snr)
}

/** Rates of successive cancellation, in decoding order. */
export function sicRates(snrs: ReadonlyArray<number>): Array<number> {
  return snrs.map((s, i) => log2(1 + s / (1 + sum(snrs.slice(i + 1)))))
}

/** Superposition downlink. User 1 is the stronger one, alpha is its power share. */
export function downlinkSuperposition(
  g1: number,
  g2: number,
  alpha: number,
): RatePair {
  return {
    r1: log2(1 + alpha * g1),
    r2: log2(1 + ((1 - alpha) * g2) / (1 + alpha * g2)),
  }
}

/** Best strong-user rate under FDMA for a required weak-user rate. */
export function downlinkFdmaBest(
  g1: number,
  g2: number,
  r2: number,
): RatePair & { readonly share: number; readonly power: number } {
  if (r2 <= 0) {
    return { r1: log2(1 + g1), r2: 0, share: 1, power: 1 }
  }
  if (r2 >= log2(1 + g2)) {
    return { r1: 0, r2, share: 0, power: 0 }
  }
  const weakPower = (weakShare: number) =>
    (weakShare * (2 ** (r2 / weakShare) - 1)) / g2
  // Smallest weak-user band that can carry r2 with all the power.
  const minShare = bisect((w) => 1 - weakPower(w), 1e-4, 1)
  const rate = (w: number) => {
    const strong = 1 - w
    const power = Math.max(0, 1 - weakPower(w))
    return strong <= 0 ? 0 : strong * log2(1 + (power * g1) / strong)
  }
  const w = argmax(rate, minShare, 1)
  return { r1: rate(w), r2, share: 1 - w, power: 1 - weakPower(w) }
}

/** Sum rate over K Rayleigh users without transmitter knowledge. */
export function sumNoCsit(totalSnr: number, users: number): number {
  return ergodic(totalSnr / users, users)
}

export function sumFdmaFading(totalSnr: number): number {
  return ergodic(totalSnr, 1)
}

/** Only the best user transmits, with power water-filled over time. */
export function sumOpportunistic(
  totalSnr: number,
  users: number,
): TimeWaterFill {
  return waterfillBestUser(totalSnr, users)
}

/** ON/OFF users: each is ON with probability `on`. */
export function onOff(
  totalSnr: number,
  users: number,
  on: number,
): { readonly active: number; readonly best: number; readonly fdma: number } {
  const active = 1 - (1 - on) ** users
  return {
    active,
    best: active * log2(1 + totalSnr / active),
    fdma: on * log2(1 + totalSnr / on),
  }
}

export type Scheduler = 'round-robin' | 'max-rate' | 'proportional'

export interface ScheduleRun {
  /** Channel energy per user and slot, mean SNR included. */
  readonly snr: Array<Array<number>>
  readonly chosen: Array<number>
  /** Average rate per user over the run. */
  readonly rates: Array<number>
  readonly airtime: Array<number>
}

/** One user per slot at constant power, on correlated Rayleigh channels. */
export function schedule(
  means: ReadonlyArray<number>,
  slots: number,
  cycles: number,
  seed: number,
  policy: Scheduler,
  memory = 60,
): ScheduleRun {
  const snr = means.map((mean, k) =>
    fadingTrace(slots, cycles, seed + 101 * k).map((x) => x * mean),
  )
  const averages = means.map(() => 1e-3)
  const totals = means.map(() => 0)
  const turns = means.map(() => 0)
  const chosen: Array<number> = []
  for (let n = 0; n < slots; n += 1) {
    const rates = snr.map((row) => log2(1 + (row[n] ?? 0)))
    const metric = rates.map((r, k) =>
      policy === 'max-rate' ? r : r / (averages[k] ?? 1),
    )
    const best =
      policy === 'round-robin'
        ? n % means.length
        : metric.indexOf(Math.max(...metric))
    chosen.push(best)
    totals[best] = (totals[best] ?? 0) + (rates[best] ?? 0)
    turns[best] = (turns[best] ?? 0) + 1
    for (let k = 0; k < averages.length; k += 1) {
      averages[k] =
        (1 - 1 / memory) * (averages[k] ?? 0) +
        (k === best ? (rates[k] ?? 0) / memory : 0)
    }
  }
  return {
    snr,
    chosen,
    rates: totals.map((t) => t / slots),
    airtime: turns.map((t) => t / slots),
  }
}
