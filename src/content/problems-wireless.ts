import { ergodic, gammaInv, statePolicies } from '@/domain/fading.ts'
import { awgn } from '@/domain/gaussian.ts'
import { fromDb, toDb } from '@/domain/math.ts'
import type { Problem } from './problem-types.ts'
import { count, n, numeric } from './problems-capacity.ts'

const r = String.raw

export const PART_TWO: ReadonlyArray<Problem> = [
  {
    id: 'which-fading',
    title: 'Classifying a fading channel',
    summary: 'Coherence time, coherence bandwidth, and fading regime.',
    lesson: '/fading',
    part: 2,
    build: (choose) => {
      const kmh = choose([108, 54, 36, 72])
      const ghz = choose([2, 3, 1.5])
      const spread = choose([2, 1, 4])
      const band = choose([10, 20, 0.1])
      const packet = choose([1, 0.5])
      const doppler = ((kmh / 3.6) * ghz * 1e9) / 3e8
      const tc = 1000 / doppler
      const bc = 1000 / spread
      const selective = band * 1000 > bc
      const name = selective ? 'Slow and frequency-selective' : 'Slow and flat'
      const other = selective ? 'Slow and flat' : 'Slow and frequency-selective'
      return {
        statement: [
          r`A car moving at ${String(kmh)} km/h receives a ${n(ghz)} GHz signal with delay spread $T_d=${String(spread)}$ µs. Signal bandwidth is ${n(band)} MHz and each codeword lasts ${n(packet)} ms. Use $T_c=1/f_D$, $B_c=1/T_d$, and $c=3\cdot10^8$ m/s.`,
        ],
        parts: [
          {
            ask: 'What is the coherence time $T_c$?',
            answer: numeric(tc, 'ms', 2),
            hint: r`Compute $f_D=v f_c/c$ with $v$ in m/s.`,
            solution: [
              {
                say: r`Convert speed to ${n(kmh / 3.6)} m/s and compute Doppler shift:`,
                tex: r`f_D=\frac{${n(kmh / 3.6)}\cdot${n(ghz)}\cdot10^9}{3\cdot10^8}=${n(doppler)}\ \text{Hz},\qquad T_c=${n(tc, 2)}\ \text{ms}`,
              },
            ],
          },
          {
            ask: 'What is the coherence bandwidth $B_c$?',
            answer: numeric(bc, 'kHz', 0),
            hint: 'Take the reciprocal of the delay spread.',
            solution: [
              {
                say: 'Invert the delay spread:',
                tex: r`B_c=\frac{1}{${String(spread)}\ \mu\text{s}}=${n(bc, 0)}\ \text{kHz}`,
              },
            ],
          },
          {
            ask: 'Which fading regime describes this link?',
            answer: {
              kind: 'choice',
              options: [
                {
                  text: name,
                  right: true,
                  reply: r`Codeword duration (${n(packet)} ms) is shorter than $T_c$, and bandwidth (${n(band)} MHz) is ${selective ? 'wider' : 'narrower'} than $B_c$.`,
                },
                {
                  text: other,
                  reply: 'Re-check how the signal bandwidth compares to $B_c$.',
                },
                {
                  text: 'Fast fading, because the car is moving quickly',
                  reply: r`Fast vs. slow compares codeword duration to $T_c$. Here the codeword finishes before the channel changes.`,
                },
              ],
            },
            hint: 'Compare codeword duration with $T_c$ and signal bandwidth with $B_c$.',
            solution: [
              {
                say: r`${n(packet)} ms $<$ ${n(tc, 2)} ms (slow), and ${n(band * 1000, 0)} kHz ${selective ? '$>$' : '$<$'} ${n(bc, 0)} kHz (${selective ? 'frequency-selective' : 'flat'}).`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'blocked-antennas',
    title: 'Two intermittently blocked antennas',
    summary:
      'Outage probability, retransmission throughput, and ergodic capacity.',
    lesson: '/fading',
    part: 2,
    build: (choose) => {
      const q = choose([0.8, 0.9, 0.7])
      const snr = choose([3, 7, 1, 15])
      const r1 = awgn(snr)
      const r2 = awgn(2 * snr)
      const some = 1 - (1 - q) ** 2
      const t1 = some * r1
      const t2 = q * q * r2
      const best = Math.max(t1, t2)
      const erg = 2 * q * (1 - q) * r1 + q * q * r2
      return {
        statement: [
          r`A two-antenna MRC receiver sees each antenna independently clear ($|h|^2=1$) with probability ${n(q)} or blocked ($|h|^2=0$) during a packet. The SNR per clear antenna is ${String(snr)} (linear), and the transmitter has no CSIT.`,
        ],
        parts: [
          {
            ask: r`At rate $R=\log_2(1+${String(snr)})$ b/s/Hz, what is the outage probability?`,
            answer: numeric(1 - some, '', 3),
            hint: 'One clear antenna suffices to support this rate.',
            solution: [
              {
                say: 'Outage occurs only if both antennas are blocked:',
                tex: r`P_{\text{out}}=(1-${n(q)})^2=${n(1 - some, 4)}`,
              },
            ],
          },
          {
            ask: 'With retransmission of lost packets, what is the best average throughput across the two candidate rates?',
            answer: numeric(best, 'b/s/Hz'),
            hint: r`Compare $\log_2(1+\gamma)$ and $\log_2(1+2\gamma)$, each multiplied by its success probability.`,
            solution: [
              {
                say: 'Targeting one clear antenna:',
                tex: r`${n(some, 4)}\cdot\log_2(${String(1 + snr)})=${n(t1)}`,
              },
              {
                say: 'Targeting both clear antennas:',
                tex: r`${n(q)}^2\cdot\log_2(${String(1 + 2 * snr)})=${n(t2)}`,
              },
              {
                say: `The ${t1 >= t2 ? 'lower' : 'higher'} rate achieves the larger throughput.`,
              },
            ],
          },
          {
            ask: 'If a single codeword spans many independent packets, what rate is reliably achievable?',
            answer: numeric(erg, 'b/s/Hz'),
            hint: r`Average $\log_2(1+\gamma\beta)$ over the three energy states (0, 1, 2).`,
            solution: [
              {
                say: 'Compute the ergodic capacity:',
                tex: r`2\cdot${n(q)}\cdot${n(1 - q)}\cdot${n(r1)}+${n(q * q)}\cdot${n(r2)}=${n(erg)}`,
              },
              {
                say: 'Coding across independent packets achieves higher average throughput than either retransmission strategy, at the cost of coding delay.',
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'outage-budget',
    title: 'SNR budget for a target outage',
    summary:
      'Sizing a slow Rayleigh link with 1 antenna, 2-branch MRC, and Alamouti.',
    lesson: '/diversity',
    part: 2,
    build: (choose) => {
      const rate = choose([2, 1, 3])
      const eps = choose([0.01, 0.001, 0.005])
      const need = 2 ** rate - 1
      const one = need / gammaInv(eps, 1)
      const two = need / Math.sqrt(2 * eps)
      return {
        statement: [
          r`A control link sends at $R=${String(rate)}$ b/s/Hz over slow, flat unit-mean Rayleigh fading without CSIT. Outage probability must not exceed ${n(100 * eps, 2)}%.`,
        ],
        parts: [
          {
            ask: 'What mean SNR is required with one receive antenna?',
            answer: numeric(toDb(one), 'dB', 1),
            hint: r`Solve $1-e^{-x}=\varepsilon$ with $x=(2^R-1)/\gamma$.`,
            solution: [
              {
                say: r`Solve for $\gamma$ (close to $(2^R-1)/\varepsilon$ at small $\varepsilon$):`,
                tex: r`\gamma=\frac{2^{${String(rate)}}-1}{-\ln(1-${n(eps, 4)})}=${n(one, 0)}=${n(toDb(one), 1)}\ \text{dB}`,
              },
            ],
          },
          {
            ask: r`What mean SNR is required with two receive antennas and MRC? (Use $P_{\text{out}}\approx x^2/2$.)`,
            answer: numeric(toDb(two), 'dB', 1),
            hint: r`Set $x=\sqrt{2\varepsilon}$.`,
            solution: [
              {
                say: 'Invert the high-SNR MRC outage approximation:',
                tex: r`\gamma=\frac{2^{${String(rate)}}-1}{\sqrt{2\cdot${n(eps, 4)}}}=${n(two, 1)}=${n(toDb(two), 1)}\ \text{dB}`,
              },
            ],
          },
          {
            ask: 'With two transmit antennas using Alamouti coding, how many extra dB are required compared to 2-antenna receive MRC?',
            answer: numeric(toDb(2), 'dB', 1),
            hint: 'Alamouti keeps diversity order 2 while splitting power across both antennas.',
            solution: [
              {
                say: r`Effective energy is $\frac12\|\mathbf h\|^2$, requiring twice the SNR (3 dB more) with the same outage slope.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'two-masts',
    title: 'Four ways to use two transmit antennas',
    summary:
      'MRT beamforming, Alamouti, naive repetition, and 1-bit selection.',
    lesson: '/diversity',
    part: 2,
    build: (choose) => {
      const [a, b] = choose([
        [1, 0.5],
        [1.2, 0.6],
        [0.9, 0.3],
        [0.8, 0.8],
      ])
      const snr = choose([10, 5, 20])
      const g1 = a * a
      const g2 = b * b
      return {
        statement: [
          r`Two transmit antennas reach one receive antenna with gains $|h_1|=${n(a)}$ and $|h_2|=${n(b)}$ that are 180° out of phase. Total transmit power over noise is ${String(snr)} (linear).`,
        ],
        parts: [
          {
            ask: 'With full CSIT, what is the maximum rate?',
            answer: numeric(awgn(snr * (g1 + g2)), 'b/s/Hz'),
            hint: r`Maximal ratio transmission achieves effective energy $\|\mathbf h\|^2$.`,
            solution: [
              {
                say: 'MRT aligns both paths in phase:',
                tex: r`\log_2\!\big(1+${String(snr)}\cdot(${n(g1)}+${n(g2)})\big)=${n(awgn(snr * (g1 + g2)))}`,
              },
            ],
          },
          {
            ask: 'Without CSIT using Alamouti coding, what rate does this channel support?',
            answer: numeric(awgn((snr * (g1 + g2)) / 2), 'b/s/Hz'),
            hint: 'Effective energy is half of MRT.',
            solution: [
              {
                say: r`Alamouti yields $\SNR=\frac12\|\mathbf h\|^2\gamma$:`,
                tex: r`\log_2\!\big(1+${String(snr)}\cdot${n((g1 + g2) / 2)}\big)=${n(awgn((snr * (g1 + g2)) / 2))}`,
              },
            ],
          },
          {
            ask: 'If both antennas transmit the identical signal with half the power each, what rate remains?',
            answer: numeric(awgn((snr * (a - b) ** 2) / 2), 'b/s/Hz'),
            hint: 'Opposite phases cause amplitudes to subtract.',
            solution: [
              {
                say: r`The receiver sees $(h_1+h_2)/\sqrt 2$, and the 180° phase cancels the amplitudes:`,
                tex: r`\log_2\!\left(1+\frac{${String(snr)}}{2}(${n(a)}-${n(b)})^2\right)=${n(awgn((snr * (a - b) ** 2) / 2))}`,
              },
              {
                say: 'Uncoordinated transmit antennas provide no diversity and can cancel destructively.',
              },
            ],
          },
          {
            ask: 'With 1 bit of feedback naming the stronger antenna, what rate does transmitting on that antenna alone give?',
            answer: numeric(awgn(snr * Math.max(g1, g2)), 'b/s/Hz'),
            hint: r`Put full power on $\max(|h_1|^2,|h_2|^2)$.`,
            solution: [
              {
                say: 'Transmit selection gives:',
                tex: r`\log_2(1+${String(snr)}\cdot${n(Math.max(g1, g2))})=${n(awgn(snr * Math.max(g1, g2)))}`,
              },
              {
                say: r`Because $\max(|h_1|^2,|h_2|^2)\ge\frac12\|\mathbf h\|^2$, selection always matches or beats Alamouti.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'constant-power',
    title: 'Channel inversion with K receive antennas',
    summary:
      'Zero-outage capacity and the array size needed to limit power loss.',
    lesson: '/diversity',
    part: 2,
    build: (choose) => {
      const k = choose([4, 3, 5, 6])
      const snrDb = choose([10, 5, 13])
      const snr = fromDb(snrDb)
      const limit = choose([0.5, 0.25, 1])
      const ratio = fromDb(limit)
      const antennas = Math.ceil(ratio / (ratio - 1) - 1e-9)
      return {
        statement: [
          r`A base station with ${String(k)} receive antennas and MRC instructs a phone to invert the channel so received SNR stays constant. Branches are i.i.d. unit-mean Rayleigh, and the phone's mean transmit power gives ${String(snrDb)} dB SNR per antenna.`,
        ],
        parts: [
          {
            ask: 'What constant zero-outage rate can the phone sustain?',
            answer: numeric(awgn((k - 1) * snr), 'b/s/Hz'),
            hint: r`For $K$ Rayleigh branches, $\E[1/\beta]=\frac1{K-1}$.`,
            solution: [
              {
                say: 'Channel inversion yields an AWGN channel with $K-1$ effective branches:',
                tex: r`\log_2\!\big(1+${String(k - 1)}\cdot${n(snr, 2)}\big)=${n(awgn((k - 1) * snr))}`,
              },
            ],
          },
          {
            ask: 'How many dB does inversion lose relative to a non-fading $K$-antenna array?',
            answer: numeric(toDb(k / (k - 1)), 'dB', 2),
            hint: r`Compare effective array gains $K-1$ and $K$.`,
            solution: [
              {
                say: 'Compute the SNR ratio in dB:',
                tex: r`10\log_{10}\frac{${String(k)}}{${String(k - 1)}}=${n(toDb(k / (k - 1)), 2)}\ \text{dB}`,
              },
            ],
          },
          {
            ask: `How many antennas keep that inversion penalty within ${n(limit)} dB?`,
            answer: count(antennas, 'antennas'),
            hint: r`Solve $\frac{K}{K-1}\le10^{${n(limit / 10, 4)}}$ and round up.`,
            solution: [
              {
                say: r`Let $\rho=10^{${n(limit / 10, 4)}}=${n(ratio, 4)}$:`,
                tex: r`K\ge\frac{\rho}{\rho-1}=${n(ratio / (ratio - 1), 2)}\;\Rightarrow\;K=${String(antennas)}`,
              },
            ],
          },
          {
            ask: 'What happens to zero-outage capacity when $K=1$?',
            answer: {
              kind: 'choice',
              options: [
                {
                  text: 'It drops to zero.',
                  right: true,
                  reply: r`$\E[1/\beta]=\int_0^\infty\frac{e^{-\beta}}{\beta}\,d\beta$ diverges: inverting single-antenna Rayleigh fades requires infinite average power.`,
                },
                {
                  text: 'It loses 3 dB.',
                  reply:
                    'The 3 dB penalty occurs at $K=2$. With one antenna, inversion requires infinite average power.',
                },
              ],
            },
            hint: r`Evaluate the formula at $K=1$.`,
            solution: [
              {
                say: r`At $K=1$, $\log_2(1+(K-1)\gamma)=0$.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'good-or-poor',
    title: 'Power policies on a two-state channel',
    summary: 'Constant power, channel inversion, and water-filling over time.',
    lesson: '/fast-fading',
    part: 2,
    build: (choose) => {
      const good = choose([0.5, 0.6, 0.75])
      const weak = choose([0.25, 0.2, 0.1])
      const snr = choose([1, 2, 1.5])
      const p = statePolicies(
        [
          { gain: 1, prob: good },
          { gain: weak, prob: 1 - good },
        ],
        snr,
      )
      const threshold = good * (1 / weak - 1)
      const silent = (p.powers[1] ?? 0) <= 0
      return {
        statement: [
          r`A fast-fading channel is good ($|h|^2=1$) with probability ${n(good)} and poor ($|h|^2=${n(weak)}$) otherwise. Both ends know the state, and the mean transmit SNR is ${n(snr)} (linear).`,
        ],
        parts: [
          {
            ask: 'What rate does constant power achieve?',
            answer: numeric(p.noCsit, 'b/s/Hz'),
            hint: 'Average the instantaneous rate across both states.',
            solution: [
              {
                say: 'Evaluate the ergodic capacity:',
                tex: r`${n(good)}\log_2(1+${n(snr)})+${n(1 - good)}\log_2(1+${n(weak * snr, 4)})=${n(p.noCsit)}`,
              },
            ],
          },
          {
            ask: 'What rate does channel inversion achieve?',
            answer: numeric(p.inversion, 'b/s/Hz'),
            hint: r`Use $\log_2\big(1+\gamma/\E[1/\beta]\big)$.`,
            solution: [
              {
                say: 'Compute $\\E[1/\\beta]$:',
                tex: r`\E[1/\beta]=${n(good)}+\frac{${n(1 - good)}}{${n(weak)}}=${n(good + (1 - good) / weak)}`,
              },
              {
                say: 'Substitute into the inversion formula:',
                tex: r`\log_2\!\left(1+\frac{${n(snr)}}{${n(good + (1 - good) / weak)}}\right)=${n(p.inversion)}`,
              },
            ],
          },
          {
            ask: 'What rate does water-filling achieve?',
            answer: numeric(p.waterfilling, 'b/s/Hz'),
            hint: 'Check whether putting all power in the good state raises the water level above the poor-state floor $1/|h_{\\text{poor}}|^2$.',
            solution: [
              silent
                ? {
                    say: r`Allocating all power to the good state gives SNR $${n(snr)}/${n(good)}=${n(snr / good)}$ and water level ${n(p.level)}, which is at or below the poor floor ${n(1 / weak)}. The poor state stays silent:`,
                    tex: r`${n(good)}\log_2(1+${n(snr / good)})=${n(p.waterfilling)}`,
                  }
                : {
                    say: r`Both states are active with water level $\nu=${n(snr)}+${n(good)}+\frac{${n(1 - good)}}{${n(weak)}}=${n(p.level)}$:`,
                    tex: r`${n(good)}\log_2${n(p.level)}+${n(1 - good)}\log_2(${n(weak)}\cdot${n(p.level)})=${n(p.waterfilling)}`,
                  },
            ],
          },
          {
            ask: 'Above what mean SNR does water-filling begin allocating power to the poor state?',
            answer: numeric(threshold, ''),
            hint: 'Find the mean SNR where the water level reaches the poor-state floor.',
            solution: [
              {
                say: r`At $\nu=${n(1 / weak)}$, the good state uses power $${n(1 / weak)}-1$ during fraction ${n(good)} of the time:`,
                tex: r`${n(good)}\cdot(${n(1 / weak)}-1)=${n(threshold)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'fading-tax',
    title: 'High-SNR ergodic fading loss',
    summary: 'Asymptotic Rayleigh loss and multi-antenna ergodic bounds.',
    lesson: '/fast-fading',
    part: 2,
    build: (choose) => {
      const snrDb = choose([30, 27, 33])
      const k = choose([4, 3, 6])
      const snr = fromDb(snrDb)
      const approx = Math.log2(snr) - 0.8327
      return {
        statement: [
          r`A long codeword spans many i.i.d. unit-mean Rayleigh fades at mean SNR ${String(snrDb)} dB per antenna without CSIT. Use $\E[\log_2\beta]=-0.833$ for a single Rayleigh branch.`,
        ],
        parts: [
          {
            ask: 'Estimate the single-antenna ergodic capacity.',
            answer: numeric(approx, 'b/s/Hz', 2),
            hint: r`At high SNR, $\log_2(1+\gamma\beta)\approx\log_2\gamma+\log_2\beta$.`,
            solution: [
              {
                say: 'Apply the high-SNR approximation:',
                tex: r`C\approx\log_2${n(snr, 0)}-0.833=${n(approx, 2)}`,
              },
              {
                say: r`Exact numerical integration gives ${n(ergodic(snr), 2)} b/s/Hz.`,
              },
            ],
          },
          {
            ask: 'How many dB of extra power offset that fading loss?',
            answer: numeric(toDb(2 ** 0.8327), 'dB', 1),
            hint: 'Each 1 b/s/Hz at high SNR corresponds to 3 dB (a factor of 2 in power).',
            solution: [
              {
                say: 'Convert 0.833 bits into dB:',
                tex: r`10\log_{10}2^{0.833}=2.5\ \text{dB}`,
              },
            ],
          },
          {
            ask: `With ${String(k)} receive antennas and MRC, what upper bound on the fading rate loss follows from the two ergodic-capacity bounds?`,
            answer: numeric(awgn(k * snr) - awgn((k - 1) * snr), 'b/s/Hz', 2),
            hint: r`Use the sandwich bound $\log_2(1+(K-1)\gamma)\le C_{\text{erg}}\le\log_2(1+K\gamma)$.`,
            solution: [
              {
                say: 'At high SNR, the gap between upper and lower bounds is:',
                tex: r`\log_2\frac{K}{K-1}=\log_2\frac{${String(k)}}{${String(k - 1)}}=${n(Math.log2(k / (k - 1)), 2)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'ofdm-numbers',
    title: 'OFDM symbol sizing',
    summary: 'Cyclic prefix overhead and the underspread design window.',
    lesson: '/fast-fading',
    part: 2,
    build: (choose) => {
      const spread = choose([4, 5, 2])
      const band = choose([15.36, 7.68, 30.72])
      const size = choose([1024, 512, 2048])
      const useful = size / band
      const overhead = spread / (useful + spread)
      const target = choose([0.05, 0.1])
      const needed = (spread * (1 - target)) / target
      return {
        statement: [
          r`An OFDM link samples at ${n(band)} MHz with ${String(size)} subcarriers. Maximum delay spread is ${String(spread)} µs, and the cyclic prefix length is set equal to $T_d$.`,
        ],
        parts: [
          {
            ask: 'What is the useful symbol duration $T_u$?',
            answer: numeric(useful, 'µs', 1),
            hint: 'Divide FFT size by sampling rate.',
            solution: [
              {
                say: 'Compute useful duration:',
                tex: r`T_u=\frac{${String(size)}}{${n(band)}\ \text{MHz}}=${n(useful, 1)}\ \mu\text{s}`,
              },
            ],
          },
          {
            ask: 'What fraction of symbol time goes to the cyclic prefix?',
            answer: numeric(overhead, '', 3),
            hint: r`Evaluate $T_{cp}/(T_u+T_{cp})$.`,
            solution: [
              {
                say: 'Compute prefix overhead:',
                tex: r`\frac{${String(spread)}}{${n(useful, 1)}+${String(spread)}}=${n(overhead)}`,
              },
            ],
          },
          {
            ask: `How long must $T_u$ be to keep cyclic prefix overhead at or below ${String(100 * target)}%?`,
            answer: numeric(needed, 'µs', 0),
            hint: 'Solve $T_{cp}/(T_u+T_{cp}) = \\text{target}$ for $T_u$.',
            solution: [
              {
                say: 'Solve for $T_u$:',
                tex: r`T_u=T_{cp}\,\frac{1-${n(target)}}{${n(target)}}=${n(needed, 1)}\ \mu\text{s}`,
              },
            ],
          },
          {
            ask: 'Why not make OFDM symbols ten times longer still to eliminate overhead?',
            answer: {
              kind: 'choice',
              options: [
                {
                  text: 'The channel would vary during one symbol, breaking subcarrier orthogonality.',
                  right: true,
                  reply: r`Time variation causes Doppler spread and inter-carrier interference; $T_u$ must stay well below $T_c$.`,
                },
                {
                  text: 'Total noise power would increase.',
                  reply:
                    'Noise power depends on total bandwidth, which is unchanged.',
                },
              ],
            },
            hint: 'Consider Doppler shift when the receiver moves.',
            solution: [
              {
                say: r`OFDM requires $T_d\ll T_u\ll T_c$.`,
              },
            ],
          },
        ],
      }
    },
  },
]
