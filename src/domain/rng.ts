/** Small seeded generator (mulberry32) so every run can be repeated. */
export interface Rng {
  readonly uniform: () => number
  readonly normal: () => number
  readonly exponential: () => number
  readonly pick: <A>(items: readonly [A, ...Array<A>]) => A
}

export function makeRng(seed: number): Rng {
  let state = seed >>> 0
  const uniform = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const normal = () =>
    Math.sqrt(-2 * Math.log(1 - uniform())) * Math.cos(2 * Math.PI * uniform())
  const exponential = () => -Math.log(1 - uniform())
  return {
    uniform,
    normal,
    exponential,
    pick: (items) => items[Math.floor(uniform() * items.length)] ?? items[0],
  }
}
