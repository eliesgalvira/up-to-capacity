import { describe, expect, it } from 'vitest'
import * as coding from './coding.ts'
import * as dmc from './dmc.ts'
import * as entropy from './entropy.ts'
import * as fading from './fading.ts'
import * as gaussian from './gaussian.ts'
import { F, fromDb, integrate, log2, Q, sum, toDb } from './math.ts'
import { svd2 } from './mimo.ts'
import * as mu from './multiuser.ts'
import * as source from './source.ts'
import { bestOnlyRate, uniformRate, waterfill } from './waterfill.ts'

const at = (xs: ReadonlyArray<number>, i: number) => xs[i] ?? Number.NaN

describe('entropy and source coding', () => {
  it('solves a joint table by hand values', () => {
    const j = entropy.jointEntropies([
      [0.5, 0.25],
      [0, 0.25],
    ])
    expect(j.hxy).toBeCloseTo(1.5, 12)
    expect(j.hy).toBeCloseTo(1, 12)
    expect(j.hx).toBeCloseTo(F(0.25), 12)
    expect(j.mi).toBeCloseTo(j.hx + 1 - 1.5, 12)
  })

  it('gets the softmax temperature from the mean constraint', () => {
    const r = entropy.maxEntropyWithMean([3, 2, 1, 0], 2)
    expect(r.beta).toBeCloseTo(0.4196, 3)
    expect(at(r.p, 0)).toBeCloseTo(0.4214, 3)
  })

  it('builds a dyadic Huffman code that meets the entropy', () => {
    const p = [0.5, 0.25, 0.125, 0.125]
    const code = source.huffman(p)
    expect([...code.lengths].sort()).toEqual([1, 2, 3, 3])
    expect(code.average).toBeCloseTo(entropy.entropy(p), 12)
    expect(source.kraftSum(code.lengths)).toBe(1)
  })

  it('block coding closes in on the entropy from above', () => {
    // Two-symbol blocks: L = 2 - p^2 - ... for the larger probability 0.9.
    expect(source.blockRate(0.1, 1)).toBe(1)
    expect(source.blockRate(0.1, 2)).toBeCloseTo(0.645, 10)
    for (const n of [1, 2, 3, 4, 6, 8]) {
      const rate = source.blockRate(0.1, n)
      expect(rate).toBeGreaterThanOrEqual(F(0.1))
      expect(rate).toBeLessThan(F(0.1) + 1 / n)
    }
  })

  it('typical set gathers the probability at rate H', () => {
    const t = source.typicalSet(0.2, 2000, 0.05)
    expect(t.probability).toBeGreaterThan(0.98)
    expect(t.rate).toBeLessThan(F(0.2) + 0.05)
    expect(t.rate).toBeGreaterThan(F(0.2) - 0.05)
  })
})

describe('discrete channels', () => {
  it('matches the closed forms with Blahut-Arimoto', () => {
    expect(dmc.blahutArimoto(dmc.bsc(0.11)).capacity).toBeCloseTo(
      1 - F(0.11),
      7,
    )
    expect(dmc.blahutArimoto(dmc.bec(0.3)).capacity).toBeCloseTo(0.7, 7)
    for (const p of [0.1, 0.5, 0.8]) {
      const numeric = dmc.blahutArimoto(dmc.zChannel(p))
      const closed = dmc.zCapacity(p)
      expect(numeric.capacity).toBeCloseTo(closed.capacity, 6)
      expect(at(numeric.input, 1)).toBeCloseTo(closed.noisyShare, 3)
    }
    expect(dmc.zCapacity(0.5).capacity).toBeCloseTo(log2(1.25), 12)
    expect(dmc.zCapacity(0.5).noisyShare).toBeCloseTo(0.4, 12)
    expect(dmc.zCapacity(0.9999).noisyShare).toBeCloseTo(1 / Math.E, 3)
  })

  it('recognises symmetric channels and their capacity', () => {
    const w = dmc.typewriter(4, 0.5)
    expect(dmc.isSymmetric(w)).toBe(true)
    expect(dmc.isSymmetric(dmc.zChannel(0.3))).toBe(false)
    expect(dmc.isSymmetric(dmc.bec(0.3))).toBe(false)
    expect(dmc.symmetricCapacity(w)).toBeCloseTo(1, 12)
  })

  it('never gains by cascading', () => {
    const one = dmc.bsc(0.1)
    const two = dmc.cascade(one, one)
    expect(at(two[0] ?? [], 1)).toBeCloseTo(0.18, 12)
    expect(dmc.cascadeFlip(0.1, 2)).toBeCloseTo(0.18, 12)
    expect(dmc.blahutArimoto(two).capacity).toBeLessThan(1 - F(0.1))
  })

  it('adds a noiseless symbol the way a sum channel does', () => {
    const p = 0.11
    const w = [
      [1 - p, p, 0],
      [p, 1 - p, 0],
      [0, 0, 1],
    ]
    expect(dmc.blahutArimoto(w).capacity).toBeCloseTo(
      dmc.sumChannelCapacity(1 - F(p), 0),
      6,
    )
  })
})

describe('coding limits', () => {
  it('majority vote', () => {
    expect(coding.repetitionError(0.1, 3)).toBeCloseTo(0.028, 12)
    expect(coding.repetitionError(0.1, 1)).toBeCloseTo(0.1, 12)
  })
  it('error exponent is positive below capacity and zero above', () => {
    const c = coding.bscCapacity(0.05)
    expect(coding.randomCodingExponent(0.05, c * 0.9)).toBeGreaterThan(0)
    expect(coding.randomCodingExponent(0.05, c)).toBe(0)
    // Zero rate: the cutoff rate R0 = 1 - log2(1 + 2 sqrt(p(1-p))).
    expect(coding.randomCodingExponent(0.05, 0)).toBeCloseTo(
      1 - log2(1 + 2 * Math.sqrt(0.05 * 0.95)),
      6,
    )
  })
  it('long blocks separate the two sides of capacity', () => {
    const c = coding.bscCapacity(0.05)
    expect(coding.bestBlockError(0.05, 1e4, c * 0.95)).toBeLessThan(1e-3)
    expect(coding.bestBlockError(0.05, 1e4, c * 1.05)).toBeGreaterThan(0.99)
  })
  it('Fano floor', () => {
    const floor = coding.fanoBitErrorFloor(1, 0.5)
    expect(1 - F(floor)).toBeCloseTo(0.5, 9)
    expect(coding.fanoBitErrorFloor(0.4, 0.5)).toBe(0)
  })
})

describe('gaussian channel', () => {
  it('hits the -1.59 dB limit', () => {
    expect(toDb(gaussian.minEbN0(0))).toBeCloseTo(-1.5917, 4)
    expect(gaussian.minEbN0(1)).toBe(1)
    expect(gaussian.awgnBandwidth(1, 1e6)).toBeCloseTo(1 / Math.LN2, 5)
  })
  it('constellation curves stay under capacity and saturate', () => {
    expect(gaussian.qamMi(16, fromDb(30))).toBeCloseTo(4, 3)
    expect(gaussian.qamMi(4, fromDb(0))).toBeLessThan(1)
    // Known value: BPSK reaches rate 1/2 at Es/N0 = -2.82 dB, snr = 2 Es/N0.
    expect(gaussian.bpskSoft(2 * fromDb(-2.823))).toBeCloseTo(0.5, 3)
    expect(gaussian.bpskHard(1)).toBeCloseTo(1 - F(Q(1)), 12)
    expect(gaussian.bpskHard(1)).toBeLessThan(gaussian.bpskSoft(1))
  })
  it('shaping loss grows towards 1.53 dB and never passes it', () => {
    const lossAt = (db: number) =>
      db - toDb(2 ** gaussian.qamMi(16384, fromDb(db)) - 1)
    expect(lossAt(20)).toBeLessThan(lossAt(27))
    expect(lossAt(27)).toBeLessThan(lossAt(34))
    expect(lossAt(34)).toBeGreaterThan(1.45)
    expect(lossAt(34)).toBeLessThan(10 * Math.log10((Math.PI * Math.E) / 6))
  })
  it('quantised entropy tracks h - log step, with a step^2 correction', () => {
    const gap = (step: number) =>
      gaussian.quantisedGaussianEntropy(step) -
      (gaussian.differentialEntropy.gaussian(1) - log2(step))
    expect(gap(0.02)).toBeCloseTo(0, 4)
    expect(gap(0.1)).toBeCloseTo((0.1 ** 2 / 24) * Math.LOG2E, 6)
  })
})

describe('water-filling and MIMO', () => {
  it('leaves poor channels dry', () => {
    const w = waterfill([1, 1 / 4, 1 / 4], 2)
    expect(w.powers).toEqual([2, 0, 0])
    const more = waterfill([1, 1 / 4, 1 / 4], 6)
    expect(at(more.powers, 0)).toBeCloseTo(4, 12)
    expect(at(more.powers, 1)).toBeCloseTo(1, 12)
    expect(sum(more.powers)).toBeCloseTo(6, 12)
  })
  it('beats both simple policies', () => {
    for (const p of [0.1, 1, 10, 100]) {
      const g = [2, 0.7, 0.2]
      const best = waterfill(g, p).total
      expect(best).toBeGreaterThanOrEqual(uniformRate(g, p) - 1e-12)
      expect(best).toBeGreaterThanOrEqual(bestOnlyRate(g, p) - 1e-12)
    }
  })
  it('rebuilds the channel from its SVD', () => {
    const h = [
      [1.2, 0.4],
      [-0.3, 0.8],
    ] as const
    const { s, u, v } = svd2(h)
    const back = (i: 0 | 1, j: 0 | 1) =>
      s[0] * u[0][i] * v[0][j] + s[1] * u[1][i] * v[1][j]
    expect(back(0, 0)).toBeCloseTo(1.2, 10)
    expect(back(0, 1)).toBeCloseTo(0.4, 10)
    expect(back(1, 0)).toBeCloseTo(-0.3, 10)
    expect(back(1, 1)).toBeCloseTo(0.8, 10)
    expect(s[0]).toBeGreaterThanOrEqual(s[1])
  })
})

describe('fading', () => {
  it('gamma distribution is consistent', () => {
    expect(fading.gammaCdf(0.01, 1)).toBeCloseTo(1 - Math.exp(-0.01), 14)
    for (const k of [1, 2, 4, 8]) {
      const numeric = integrate((x) => fading.gammaPdf(x, k), 0, 3, 2000)
      expect(fading.gammaCdf(3, k)).toBeCloseTo(numeric, 8)
      expect(fading.gammaCdf(fading.gammaInv(0.01, k), k)).toBeCloseTo(0.01, 9)
    }
  })
  it('stays finite for large arrays', () => {
    // Wilson-Hilferty approximation of the 1% point of a gamma variable.
    for (const k of [64, 256, 512]) {
      const wh = (1 - 1 / (9 * k) - 2.3263 / (3 * Math.sqrt(k))) ** 3
      expect(fading.gammaInv(0.01, k) / k).toBeCloseTo(wh, 3)
      expect(fading.gammaCdf(k, k)).toBeGreaterThan(0.5)
      expect(fading.gammaCdf(k, k)).toBeLessThan(0.52)
    }
  })

  it('outage capacity at 1% for one and two branches', () => {
    const low = 1e-4
    const share = (k: number) =>
      fading.outageCapacity(0.01, low, k) / gaussian.awgn(low)
    expect(share(1)).toBeCloseTo(0.01, 3)
    expect(share(2)).toBeGreaterThan(0.14)
    expect(share(2)).toBeLessThan(0.15)
  })
  it('ergodic capacity loses 0.83 bit at high SNR', () => {
    const snr = 1e6
    expect(gaussian.awgn(snr) - fading.ergodic(snr)).toBeCloseTo(0.8327, 2)
    // Closed form e^(1/s) E1(1/s) / ln 2 at s = 1 equals 0.8604 bits.
    expect(fading.ergodic(1)).toBeCloseTo(0.86035, 4)
  })
  it('K antennas sit between K - 1 and K Gaussian antennas', () => {
    for (const k of [2, 3, 6]) {
      const c = fading.ergodic(10, k)
      expect(c).toBeGreaterThan(gaussian.awgn(10 * (k - 1)))
      expect(c).toBeLessThan(gaussian.awgn(10 * k))
    }
  })
  it('selection combining mean is the harmonic number', () => {
    const mean = integrate((x) => x * fading.selectionPdf(x, 4), 0, 50, 4000)
    expect(mean).toBeCloseTo(fading.harmonic(4), 6)
  })
  it('orders the policies of a two-state channel', () => {
    const s = fading.statePolicies(
      [
        { gain: 1, prob: 0.8 },
        { gain: 0.05, prob: 0.2 },
      ],
      1,
    )
    expect(s.inversion).toBeLessThan(s.noCsit)
    expect(s.noCsit).toBeLessThan(s.waterfilling)
    expect(s.waterfilling).toBeCloseTo(0.8 * log2(1 + 1 / 0.8), 12)
    expect(s.waterfilling).toBeGreaterThan(s.awgn)
  })
  it('water-filling in time meets its power budget and beats uniform power', () => {
    for (const snr of [0.01, 0.1, 1, 10]) {
      const w = fading.waterfillRayleigh(snr)
      const spent = integrate(
        (x) => (w.level - 1 / x) * Math.exp(-x),
        1 / w.level,
        50,
        20000,
      )
      expect(spent / snr).toBeCloseTo(1, 3)
      expect(w.capacity).toBeGreaterThan(fading.ergodic(snr))
    }
  })
  it('simulated trace has unit mean energy', () => {
    const trace = fading.fadingTrace(40000, 4000, 3, 40)
    expect(sum(trace) / trace.length).toBeCloseTo(1, 1)
  })
})

describe('multiuser', () => {
  it('uplink corners share the sum rate', () => {
    const r = mu.uplinkRegion(10, 3)
    expect(r.a.r1 + r.a.r2).toBeCloseTo(r.sum, 12)
    expect(r.b.r1 + r.b.r2).toBeCloseTo(r.sum, 12)
    expect(mu.insideUplink(r, r.a)).toBe(true)
    expect(mu.insideUplink(r, { r1: r.r1Max, r2: r.r2Max })).toBe(false)
  })
  it('rate splitting walks along the sum-rate edge', () => {
    const r = mu.uplinkRegion(10, 3)
    for (const beta of [0, 0.3, 0.8, 1]) {
      const p = mu.rateSplit(10, 3, beta)
      expect(p.r1 + p.r2).toBeCloseTo(r.sum, 12)
    }
    expect(mu.rateSplit(10, 3, 1).r2).toBeCloseTo(r.b.r2, 12)
    expect(mu.rateSplit(10, 3, 0).r2).toBeCloseTo(r.a.r2, 12)
  })
  it('FDMA touches the edge only at the power-proportional split', () => {
    const p = mu.uplinkFdma(10, 3, 10 / 13)
    expect(p.r1 + p.r2).toBeCloseTo(log2(14), 12)
    const q = mu.uplinkFdma(10, 3, 0.5)
    expect(q.r1 + q.r2).toBeLessThan(log2(14))
  })
  it('CDMA saturates at log2 e', () => {
    expect(mu.cdmaSum(1, 1e5)).toBeCloseTo(Math.LOG2E, 4)
    expect(sum(mu.sicRates([1, 1, 1, 1]))).toBeCloseTo(mu.sicSum(1, 4), 12)
  })
  it('superposition beats FDMA unless the users are equal', () => {
    for (const alpha of [0.05, 0.2, 0.6]) {
      const s = mu.downlinkSuperposition(100, 1, alpha)
      expect(s.r1).toBeGreaterThan(mu.downlinkFdmaBest(100, 1, s.r2).r1)
      const e = mu.downlinkSuperposition(5, 5, alpha)
      expect(mu.downlinkFdmaBest(5, 5, e.r2).r1).toBeCloseTo(e.r1, 5)
    }
  })
  it('sum capacity over fading users', () => {
    expect(mu.sumNoCsit(1, 16)).toBeLessThan(1)
    expect(mu.sumNoCsit(1, 16)).toBeGreaterThan(mu.sumNoCsit(1, 2))
    expect(mu.sumOpportunistic(1, 16).capacity).toBeGreaterThan(2)
    expect(mu.onOff(1, 20, 0.1).active).toBeCloseTo(0.8784, 4)
  })
  it('schedulers give every slot to one user', () => {
    const run = mu.schedule([4, 1], 400, 20, 5, 'proportional')
    expect(sum(run.airtime)).toBeCloseTo(1, 12)
    expect(Math.min(...run.airtime)).toBeGreaterThan(0.3)
    const greedy = mu.schedule([4, 1], 400, 20, 5, 'max-rate')
    expect(sum(greedy.rates)).toBeGreaterThanOrEqual(sum(run.rates))
  })
})
