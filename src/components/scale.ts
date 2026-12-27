import { powerOfTen } from '@/lib/format.ts'

export interface Axis {
  readonly min: number
  readonly max: number
  readonly label: string
  readonly log?: boolean
  /** Only whole numbers exist, as for antennas. Sample the series on them. */
  readonly discrete?: boolean
  readonly ticks?: ReadonlyArray<number>
  readonly format?: (value: number) => string
}

export interface Scale {
  readonly x: (value: number) => number
  readonly y: (value: number) => number
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
  readonly width: number
}

/** Text and shapes share four data roles plus ink for reference curves. */
export type Tone = 'rate' | 'loss' | 'power' | 'peer' | 'ink' | 'soft'

export function toneVar(tone: Tone): string {
  return `var(--${tone})`
}

export function makeTicks(axis: Axis, target: number): Array<number> {
  if (axis.ticks !== undefined) {
    return [...axis.ticks]
  }
  if (axis.log === true) {
    const a = Math.ceil(Math.log10(axis.min) - 1e-9)
    const b = Math.floor(Math.log10(axis.max) + 1e-9)
    const step = Math.max(1, Math.ceil((b - a) / target))
    const ticks: Array<number> = []
    for (let e = a; e <= b; e += step) {
      ticks.push(10 ** e)
    }
    return ticks
  }
  const raw = (axis.max - axis.min) / target
  const base = 10 ** Math.floor(Math.log10(raw))
  const step = ([1, 2, 5, 10].find((m) => m * base >= raw - 1e-12) ?? 10) * base
  const ticks: Array<number> = []
  for (
    let k = Math.ceil(axis.min / step - 1e-9);
    k * step <= axis.max + step * 1e-9;
    k += 1
  ) {
    ticks.push(Number((k * step).toPrecision(12)))
  }
  return ticks
}

export function formatTick(axis: Axis, value: number): string {
  if (axis.format !== undefined) {
    return axis.format(value)
  }
  if (axis.log === true) {
    return powerOfTen(Math.round(Math.log10(value)))
  }
  return String(Number(value.toPrecision(6))).replace('-', '−')
}

export function position(axis: Axis, value: number): number {
  if (axis.log === true) {
    const a = Math.log10(axis.min)
    const b = Math.log10(axis.max)
    return (Math.log10(Math.max(value, axis.min * 1e-6)) - a) / (b - a)
  }
  return (value - axis.min) / (axis.max - axis.min)
}

export function invert(axis: Axis, share: number): number {
  if (axis.log === true) {
    const a = Math.log10(axis.min)
    const b = Math.log10(axis.max)
    return 10 ** (a + share * (b - a))
  }
  return axis.min + share * (axis.max - axis.min)
}

export type Point = readonly [number, number]

/** Linear interpolation along a curve sorted by x. Null outside its range. */
export function valueAt(
  points: ReadonlyArray<Point>,
  x: number,
): number | null {
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1]
    const b = points[i]
    if (a !== undefined && b !== undefined && x >= a[0] && x <= b[0]) {
      const span = b[0] - a[0]
      return span === 0 ? b[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / span
    }
  }
  return null
}

/** Sample a function into curve points. */
export function curve(
  f: (x: number) => number,
  min: number,
  max: number,
  n = 121,
): Array<Point> {
  return Array.from({ length: n }, (_, i): Point => {
    const x = min + ((max - min) * i) / (n - 1)
    return [x, f(x)]
  })
}
