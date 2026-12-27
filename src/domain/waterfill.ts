import { log2, sum } from './math.ts'

export interface WaterFill {
  /** Water level, in the same unit as power. */
  readonly level: number
  readonly powers: Array<number>
  readonly rates: Array<number>
  readonly total: number
  readonly active: number
}

/** Pour `power` over parallel complex channels with floors 1/gain. */
export function waterfill(
  gains: ReadonlyArray<number>,
  power: number,
): WaterFill {
  const floors = gains.map((g) => (g <= 0 ? Infinity : 1 / g))
  const sorted = floors.filter(Number.isFinite).sort((a, b) => a - b)
  let level = 0
  let active = 0
  for (let k = 1; k <= sorted.length; k += 1) {
    const candidate = (power + sum(sorted.slice(0, k))) / k
    if (candidate > (sorted[k - 1] ?? Infinity)) {
      level = candidate
      active = k
    }
  }
  const powers = floors.map((f) => Math.max(0, level - f))
  return { ...ratesOf(gains, powers), level, powers, active }
}

export function ratesOf(
  gains: ReadonlyArray<number>,
  powers: ReadonlyArray<number>,
): { readonly rates: Array<number>; readonly total: number } {
  const rates = gains.map((g, i) => log2(1 + g * (powers[i] ?? 0)))
  return { rates, total: sum(rates) }
}

/** Same power on every channel. */
export function uniformRate(
  gains: ReadonlyArray<number>,
  power: number,
): number {
  return ratesOf(
    gains,
    gains.map(() => power / gains.length),
  ).total
}

/** All the power on the strongest channel. */
export function bestOnlyRate(
  gains: ReadonlyArray<number>,
  power: number,
): number {
  return log2(1 + Math.max(...gains) * power)
}
