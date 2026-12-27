/** Numerical helpers shared by every engine. No DOM, no React. */

export function log2(x: number): number {
  return Math.log2(x)
}

export function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x))
}

export function sum(xs: ReadonlyArray<number>): number {
  return xs.reduce((total, x) => total + x, 0)
}

export function linspace(a: number, b: number, n: number): Array<number> {
  return Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1))
}

export function fromDb(db: number): number {
  return 10 ** (db / 10)
}

export function toDb(x: number): number {
  return 10 * Math.log10(x)
}

/** x log2(1/x), continuous at zero. */
export function plogp(p: number): number {
  return p <= 0 ? 0 : -p * Math.log2(p)
}

/** Binary entropy function in bits. */
export function F(p: number): number {
  return plogp(p) + plogp(1 - p)
}

/** Composite Simpson rule on n (even) intervals. */
export function integrate(
  f: (x: number) => number,
  a: number,
  b: number,
  n = 400,
): number {
  const m = n % 2 === 0 ? n : n + 1
  const h = (b - a) / m
  let total = f(a) + f(b)
  for (let i = 1; i < m; i += 1) {
    total += f(a + i * h) * (i % 2 === 0 ? 2 : 4)
  }
  return (total * h) / 3
}

/** Root of an increasing (or decreasing) function inside [a, b]. */
export function bisect(
  f: (x: number) => number,
  a: number,
  b: number,
  steps = 80,
): number {
  let lo = a
  let hi = b
  const rising = f(b) >= f(a)
  for (let i = 0; i < steps; i += 1) {
    const mid = (lo + hi) / 2
    if (f(mid) < 0 === rising) {
      lo = mid
    } else {
      hi = mid
    }
  }
  return (lo + hi) / 2
}

/** Maximiser of a unimodal function by golden-section search. */
export function argmax(
  f: (x: number) => number,
  a: number,
  b: number,
  steps = 90,
): number {
  const g = (Math.sqrt(5) - 1) / 2
  let lo = a
  let hi = b
  for (let i = 0; i < steps; i += 1) {
    const x1 = hi - g * (hi - lo)
    const x2 = lo + g * (hi - lo)
    if (f(x1) < f(x2)) {
      lo = x1
    } else {
      hi = x2
    }
  }
  return (lo + hi) / 2
}

/** Complementary error function, relative error below 1.2e-7. */
export function erfc(x: number): number {
  const z = Math.abs(x)
  const t = 1 / (1 + 0.5 * z)
  const coefficients = [
    -1.26551223, 1.00002368, 0.37409196, 0.09678418, -0.18628806, 0.27886807,
    -1.13520398, 1.48851587, -0.82215223, 0.17087277,
  ]
  const poly = coefficients.reduceRight((acc, c) => acc * t + c, 0)
  const r = t * Math.exp(-z * z + poly)
  return x >= 0 ? r : 2 - r
}

/** Gaussian tail probability Pr(N(0,1) > x). */
export function Q(x: number): number {
  return 0.5 * erfc(x / Math.SQRT2)
}

export function factorial(n: number): number {
  let r = 1
  for (let i = 2; i <= n; i += 1) {
    r *= i
  }
  return r
}

export function logFactorial(n: number): number {
  let r = 0
  for (let i = 2; i <= n; i += 1) {
    r += Math.log(i)
  }
  return r
}

export function choose(n: number, k: number): number {
  return Math.round(
    Math.exp(logFactorial(n) - logFactorial(k) - logFactorial(n - k)),
  )
}

/** Binomial probability, computed through logs so large n is safe. */
export function binomial(n: number, k: number, p: number): number {
  if (p <= 0) {
    return k === 0 ? 1 : 0
  }
  if (p >= 1) {
    return k === n ? 1 : 0
  }
  return Math.exp(
    logFactorial(n) -
      logFactorial(k) -
      logFactorial(n - k) +
      k * Math.log(p) +
      (n - k) * Math.log(1 - p),
  )
}
