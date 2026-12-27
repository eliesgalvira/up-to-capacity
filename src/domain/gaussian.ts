import { bscCapacity } from './coding.ts'
import { integrate, linspace, log2, Q, sum } from './math.ts'

/** Bits per real channel use. */
export function awgnReal(snr: number): number {
  return 0.5 * log2(1 + snr)
}

/** Bits per complex channel use, which is also b/s/Hz. */
export function awgn(snr: number): number {
  return log2(1 + snr)
}

/** Rate in the unit of `bandwidth` for a received power-to-noise-density ratio. */
export function awgnBandwidth(pOverN0: number, bandwidth: number): number {
  return bandwidth <= 0 ? 0 : bandwidth * log2(1 + pOverN0 / bandwidth)
}

/** Ceiling of the rate as bandwidth grows without limit. */
export function widebandLimit(pOverN0: number): number {
  return pOverN0 / Math.LN2
}

/** Minimum Eb/N0 (linear) at a spectral efficiency in b/s/Hz. */
export function minEbN0(efficiency: number): number {
  return efficiency === 0 ? Math.LN2 : (2 ** efficiency - 1) / efficiency
}

/** Equally spaced real points with zero mean and unit energy. */
export function pam(m: number): Array<number> {
  const raw = Array.from({ length: m }, (_, i) => 2 * i - (m - 1))
  const energy = sum(raw.map((x) => x * x)) / m
  return raw.map((x) => x / Math.sqrt(energy))
}

/**
 * Mutual information of an equiprobable real constellation in Gaussian noise
 * of variance 1/snr, in bits per real channel use.
 */
export function constellationMi(
  points: ReadonlyArray<number>,
  snr: number,
): number {
  const sigma = 1 / Math.sqrt(snr)
  const m = points.length
  const loss = points.map((x) =>
    integrate(
      (z) => {
        const n = z * sigma
        const inner = sum(
          points.map((other) => {
            const d = x - other + n
            return Math.exp((n * n - d * d) / (2 * sigma * sigma))
          }),
        )
        return (
          (Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI)) * Math.log2(inner)
        )
      },
      -7,
      7,
      160,
    ),
  )
  return Math.max(0, log2(m) - sum(loss) / m)
}

/** Square QAM is a pair of PAM streams, each at the same SNR. */
export function qamMi(m: number, snr: number): number {
  return 2 * constellationMi(pam(Math.round(Math.sqrt(m))), snr)
}

/** Antipodal signalling on a real channel, soft receiver. */
export function bpskSoft(snr: number): number {
  return constellationMi([-1, 1], snr)
}

/** Antipodal signalling after a sign detector: a BSC with p = Q(sqrt(snr)). */
export function bpskHard(snr: number): number {
  return bscCapacity(Q(Math.sqrt(snr)))
}

/** Differential entropy of common densities, in bits. */
export const differentialEntropy = {
  gaussian: (variance: number) => 0.5 * log2(2 * Math.PI * Math.E * variance),
  uniform: (width: number) => log2(width),
  exponential: (mean: number) => log2(Math.E * mean),
  laplace: (variance: number) => log2(2 * Math.E * Math.sqrt(variance / 2)),
}

/** Entropy of a unit Gaussian after rounding to steps of size `step`. */
export function quantisedGaussianEntropy(step: number): number {
  const reach = Math.ceil(9 / step)
  return sum(
    linspace(-reach, reach, 2 * reach + 1).map((k) => {
      const lo = (k - 0.5) * step
      const p = Math.abs(Q(lo) - Q(lo + step))
      return p <= 1e-300 ? 0 : -p * log2(p)
    }),
  )
}
