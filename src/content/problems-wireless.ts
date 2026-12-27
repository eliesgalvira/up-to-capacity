import { ergodic, gammaInv, statePolicies } from '@/domain/fading.ts'
import { awgn } from '@/domain/gaussian.ts'
import { fromDb, toDb } from '@/domain/math.ts'
import type { Problem } from './problem-types.ts'
import { count, n, numeric } from './problems-capacity.ts'

const r = String.raw

export const PART_TWO: ReadonlyArray<Problem> = [
  {
    id: 'which-fading',
    title: 'Name the fading',
    summary: 'From speed, carrier and echoes to the right model.',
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
          r`A car at ${String(kmh)} km/h receives a ${n(ghz)} GHz signal. The echoes arrive over ${String(spread)} µs. The signal is ${n(band)} MHz wide and each codeword lasts ${n(packet)} ms. Use $T_c=1/f_D$, $B_c=1/T_d$ and $c=3\cdot10^8$ m/s.`,
        ],
        parts: [
          {
            ask: 'What is the coherence time?',
            answer: numeric(tc, 'ms', 2),
            hint: r`$f_D=v f_c/c$ with $v$ in m/s.`,
            solution: [
              {
                say: r`The speed is ${n(kmh / 3.6)} m/s.`,
                tex: r`f_D=\frac{${n(kmh / 3.6)}\cdot${n(ghz)}\cdot10^9}{3\cdot10^8}=${n(doppler)}\ \text{Hz},\qquad T_c=${n(tc, 2)}\ \text{ms}`,
              },
            ],
          },
          {
            ask: 'What is the coherence bandwidth?',
            answer: numeric(bc, 'kHz', 0),
            hint: 'The inverse of the delay spread.',
            solution: [
              {
                say: 'Directly,',
                tex: r`B_c=\frac{1}{${String(spread)}\ \mu\text{s}}=${n(bc, 0)}\ \text{kHz}`,
              },
            ],
          },
          {
            ask: 'Which model fits this link?',
            answer: {
              kind: 'choice',
              options: [
                {
                  text: name,
                  right: true,
                  reply: r`The codeword of ${n(packet)} ms is shorter than $T_c$, and the band of ${n(band)} MHz is ${selective ? 'wider' : 'narrower'} than $B_c$.`,
                },
                {
                  text: other,
                  reply:
                    'Compare the signal bandwidth with the coherence bandwidth again.',
                },
                {
                  text: 'Fast fading, because the car is moving quickly',
                  reply: r`Fast fading means that one codeword sees many channel states. Here it ends before the channel changes.`,
                },
              ],
            },
            hint: 'Two comparisons: duration with coherence time, bandwidth with coherence bandwidth.',
            solution: [
              {
                say: r`${n(packet)} ms $<$ ${n(tc, 2)} ms, so slow. ${n(band * 1000, 0)} kHz ${selective ? '$>$' : '$<$'} ${n(bc, 0)} kHz, so ${selective ? 'frequency-selective' : 'flat'}.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'blocked-antennas',
    title: 'Two antennas that get blocked',
    summary: 'Outage, safe rate and throughput with a fading you can count.',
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
          r`A receiver has two antennas and combines them with MRC. During each packet an antenna is clear, $|h|^2=1$, with probability ${n(q)}, or blocked, $|h|^2=0$. The two are independent. The SNR per clear antenna is ${String(snr)} (linear). The transmitter does not know the channel.`,
        ],
        parts: [
          {
            ask: r`It sends at $\log_2(1+${String(snr)})$ b/s/Hz. What is the outage probability?`,
            answer: numeric(1 - some, '', 3),
            hint: 'One clear antenna is enough at this rate.',
            solution: [
              {
                say: 'Only the case with both antennas blocked fails.',
                tex: r`P_{\text{out}}=(1-${n(q)})^2=${n(1 - some, 4)}`,
              },
            ],
          },
          {
            ask: 'Lost packets are repeated until they arrive. What is the best average throughput of the two sensible rates?',
            answer: numeric(best, 'b/s/Hz'),
            hint: r`Compare $\log_2(1+\gamma)$ and $\log_2(1+2\gamma)$, each times its success probability.`,
            solution: [
              {
                say: 'The cautious rate:',
                tex: r`${n(some, 4)}\cdot\log_2(${String(1 + snr)})=${n(t1)}`,
              },
              {
                say: 'The bold rate, which needs both antennas:',
                tex: r`${n(q)}^2\cdot\log_2(${String(1 + 2 * snr)})=${n(t2)}`,
              },
              {
                say: `The ${t1 >= t2 ? 'cautious' : 'bold'} rate wins.`,
              },
            ],
          },
          {
            ask: 'If one codeword could span many packets, what rate would be reliable?',
            answer: numeric(erg, 'b/s/Hz'),
            hint: 'Average the rate over the channel states.',
            solution: [
              {
                say: 'That is the ergodic capacity.',
                tex: r`2\cdot${n(q)}\cdot${n(1 - q)}\cdot${n(r1)}+${n(q * q)}\cdot${n(r2)}=${n(erg)}`,
              },
              {
                say: 'It beats both single-packet rates, at the price of delay.',
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'outage-budget',
    title: 'Power for a given outage',
    summary: 'Dimension a Rayleigh link with one antenna and with two.',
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
          r`A control link sends at $R=${String(rate)}$ b/s/Hz over slow, flat Rayleigh fading with unit mean energy. The transmitter does not know the channel. At most ${n(100 * eps, 2)}% of the packets may be lost.`,
        ],
        parts: [
          {
            ask: 'Which mean SNR does it need with one receive antenna?',
            answer: numeric(toDb(one), 'dB', 1),
            hint: r`$1-e^{-x}=\varepsilon$ with $x=(2^R-1)/\gamma$.`,
            solution: [
              {
                say: r`Solve for $\gamma$. For small $\varepsilon$ this is close to $(2^R-1)/\varepsilon$.`,
                tex: r`\gamma=\frac{2^{${String(rate)}}-1}{-\ln(1-${n(eps, 4)})}=${n(one, 0)}=${n(toDb(one), 1)}\ \text{dB}`,
              },
            ],
          },
          {
            ask: r`And with two receive antennas and MRC? Use $P_{\text{out}}\approx x^2/2$.`,
            answer: numeric(toDb(two), 'dB', 1),
            hint: r`$x=\sqrt{2\varepsilon}$.`,
            solution: [
              {
                say: 'Invert the approximation.',
                tex: r`\gamma=\frac{2^{${String(rate)}}-1}{\sqrt{2\cdot${n(eps, 4)}}}=${n(two, 1)}=${n(toDb(two), 1)}\ \text{dB}`,
              },
            ],
          },
          {
            ask: 'With two transmit antennas and the Alamouti code, how many decibels more than in the last part?',
            answer: numeric(toDb(2), 'dB', 1),
            hint: 'Same diversity, but the power is shared.',
            solution: [
              {
                say: r`The channel energy is $\frac12\|\mathbf h\|^2$, so the mean SNR must double: 3 dB more. The slope is the same.`,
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
    summary: 'Beamforming, Alamouti, the best antenna and plain repetition.',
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
          r`Two transmit antennas reach one receive antenna with gains $|h_1|=${n(a)}$ and $|h_2|=${n(b)}$ and a phase of 180° between them. The total transmit power over noise is ${String(snr)} (linear).`,
        ],
        parts: [
          {
            ask: 'The transmitter knows both gains. What is the best rate?',
            answer: numeric(awgn(snr * (g1 + g2)), 'b/s/Hz'),
            hint: r`Maximal ratio transmission sees $\|\mathbf h\|^2$.`,
            solution: [
              {
                say: 'Weights proportional to the conjugate gains align the waves.',
                tex: r`\log_2\!\big(1+${String(snr)}\cdot(${n(g1)}+${n(g2)})\big)=${n(awgn(snr * (g1 + g2)))}`,
              },
            ],
          },
          {
            ask: 'It knows nothing and uses the Alamouti code. What rate does this channel support?',
            answer: numeric(awgn((snr * (g1 + g2)) / 2), 'b/s/Hz'),
            hint: 'Half the power per symbol.',
            solution: [
              {
                say: r`The SNR is $\frac12\|\mathbf h\|^2\gamma$.`,
                tex: r`\log_2\!\big(1+${String(snr)}\cdot${n((g1 + g2) / 2)}\big)=${n(awgn((snr * (g1 + g2)) / 2))}`,
              },
            ],
          },
          {
            ask: 'It sends the same signal from both antennas with half the power each. What rate is left?',
            answer: numeric(awgn((snr * (a - b) ** 2) / 2), 'b/s/Hz'),
            hint: 'With opposite phases the amplitudes subtract.',
            solution: [
              {
                say: 'The receiver sees the sum of the gains, and opposite phases subtract.',
                tex: r`\log_2\!\left(1+\frac{${String(snr)}}{2}(${n(a)}-${n(b)})^2\right)=${n(awgn((snr * (a - b) ** 2) / 2))}`,
              },
              {
                say: 'Extra antennas give nothing reliable if the signals are not coordinated.',
              },
            ],
          },
          {
            ask: 'A single bit of feedback tells it which antenna is stronger. What rate does that antenna alone give?',
            answer: numeric(awgn(snr * Math.max(g1, g2)), 'b/s/Hz'),
            hint: 'All the power on the best antenna.',
            solution: [
              {
                say: 'Selection:',
                tex: r`\log_2(1+${String(snr)}\cdot${n(Math.max(g1, g2))})=${n(awgn(snr * Math.max(g1, g2)))}`,
              },
              {
                say: r`Since $\max(|h_1|^2,|h_2|^2)\ge\frac12\|\mathbf h\|^2$, selection never does worse than Alamouti.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'constant-power',
    title: 'A receiver that must see constant power',
    summary: 'The price of channel inversion and how antennas pay it.',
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
          r`A base station with ${String(k)} receive antennas and MRC tells a phone to adjust its power so that the received SNR never changes. The branches are independent Rayleigh with unit mean energy, and the phone's mean transmit power gives ${String(snrDb)} dB per antenna.`,
        ],
        parts: [
          {
            ask: 'What constant rate can the phone hold?',
            answer: numeric(awgn((k - 1) * snr), 'b/s/Hz'),
            hint: r`$\E[1/\beta]=\frac1{K-1}$.`,
            solution: [
              {
                say: 'Inversion turns the link into a Gaussian channel with one antenna fewer.',
                tex: r`\log_2\!\big(1+${String(k - 1)}\cdot${n(snr, 2)}\big)=${n(awgn((k - 1) * snr))}`,
              },
            ],
          },
          {
            ask: 'How many decibels does it lose compared with antennas that do not fade?',
            answer: numeric(toDb(k / (k - 1)), 'dB', 2),
            hint: r`Compare $K-1$ with $K$.`,
            solution: [
              {
                say: 'The power gains are in the ratio',
                tex: r`10\log_{10}\frac{${String(k)}}{${String(k - 1)}}=${n(toDb(k / (k - 1)), 2)}\ \text{dB}`,
              },
            ],
          },
          {
            ask: `How many antennas keep that loss within ${n(limit)} dB?`,
            answer: count(antennas, 'antennas'),
            hint: r`Solve $\frac{K}{K-1}\le10^{${n(limit / 10, 4)}}$ and round up.`,
            solution: [
              {
                say: r`With $\rho=10^{${n(limit / 10, 4)}}=${n(ratio, 4)}$:`,
                tex: r`K\ge\frac{\rho}{\rho-1}=${n(ratio / (ratio - 1), 2)}\;\Rightarrow\;K=${String(antennas)}`,
              },
            ],
          },
          {
            ask: 'What happens with a single antenna?',
            answer: {
              kind: 'choice',
              options: [
                {
                  text: 'The rate is zero.',
                  right: true,
                  reply: r`$\E[1/\beta]=\int_0^\infty\frac{e^{-\beta}}{\beta}d\beta$ diverges. Rayleigh fades are so deep that undoing them takes unlimited mean power.`,
                },
                {
                  text: 'It loses 3 dB.',
                  reply: 'That is the loss with two antennas.',
                },
              ],
            },
            hint: r`Put $K=1$ in the formula.`,
            solution: [
              {
                say: r`$\log_2(1+(K-1)\gamma)=0$ at $K=1$.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'good-or-poor',
    title: 'Spend now or wait',
    summary: 'Three power policies on a two-state channel.',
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
          r`A channel is good, $|h|^2=1$, a share ${n(good)} of the time and poor, $|h|^2=${n(weak)}$, the rest. It changes many times during a codeword. Both ends know the state. The mean transmit power over noise is ${n(snr)} (linear).`,
        ],
        parts: [
          {
            ask: 'What rate does constant power give?',
            answer: numeric(p.noCsit, 'b/s/Hz'),
            hint: 'Average the two rates.',
            solution: [
              {
                say: 'The ergodic capacity:',
                tex: r`${n(good)}\log_2(1+${n(snr)})+${n(1 - good)}\log_2(1+${n(weak * snr, 4)})=${n(p.noCsit)}`,
              },
            ],
          },
          {
            ask: 'What rate does channel inversion give?',
            answer: numeric(p.inversion, 'b/s/Hz'),
            hint: r`$\log_2\big(1+\gamma/\E[1/\beta]\big)$.`,
            solution: [
              {
                say: 'The mean of the inverse gain is',
                tex: r`\E[1/\beta]=${n(good)}+\frac{${n(1 - good)}}{${n(weak)}}=${n(good + (1 - good) / weak)}`,
              },
              {
                say: 'So',
                tex: r`\log_2\!\left(1+\frac{${n(snr)}}{${n(good + (1 - good) / weak)}}\right)=${n(p.inversion)}`,
              },
            ],
          },
          {
            ask: 'What rate does water-filling give?',
            answer: numeric(p.waterfilling, 'b/s/Hz'),
            hint: 'Try first with power only in the good state, and check the level against the floor of the poor one.',
            solution: [
              silent
                ? {
                    say: r`With power only in the good state it gets $${n(snr)}/${n(good)}=${n(snr / good)}$, so the level is ${n(p.level)}. That does not rise above the poor floor of ${n(1 / weak)}, so the poor state stays silent.`,
                    tex: r`${n(good)}\log_2(1+${n(snr / good)})=${n(p.waterfilling)}`,
                  }
                : {
                    say: r`Both states are used. The level is $\nu=${n(snr)}+${n(good)}+\frac{${n(1 - good)}}{${n(weak)}}=${n(p.level)}$.`,
                    tex: r`${n(good)}\log_2${n(p.level)}+${n(1 - good)}\log_2(${n(weak)}\cdot${n(p.level)})=${n(p.waterfilling)}`,
                  },
            ],
          },
          {
            ask: 'Above which mean power over noise does the poor state get any power?',
            answer: numeric(threshold, ''),
            hint: 'The level reaches the floor of the poor state.',
            solution: [
              {
                say: r`At that point the good state holds $${n(1 / weak)}-1$ during its share of the time.`,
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
    title: 'What fading costs a fast link',
    summary: 'Ergodic capacity at high SNR, and the bound with more antennas.',
    lesson: '/fast-fading',
    part: 2,
    build: (choose) => {
      const snrDb = choose([30, 27, 33])
      const k = choose([4, 3, 6])
      const snr = fromDb(snrDb)
      const approx = Math.log2(snr) - 0.8327
      return {
        statement: [
          r`A long codeword crosses many independent Rayleigh fades at a mean SNR of ${String(snrDb)} dB per antenna. The transmitter does not know the channel. Use $\E[\log_2\beta]=-0.833$ for one unit-mean Rayleigh branch.`,
        ],
        parts: [
          {
            ask: 'Estimate the ergodic capacity with one antenna.',
            answer: numeric(approx, 'b/s/Hz', 2),
            hint: r`At high SNR, $\log_2(1+\gamma\beta)\approx\log_2\gamma+\log_2\beta$.`,
            solution: [
              {
                say: 'Split the logarithm and average.',
                tex: r`C\approx\log_2${n(snr, 0)}-0.833=${n(approx, 2)}`,
              },
              {
                say: r`Exact integration gives ${n(ergodic(snr), 2)}.`,
              },
            ],
          },
          {
            ask: 'How many decibels more would undo the loss?',
            answer: numeric(toDb(2 ** 0.8327), 'dB', 1),
            hint: 'Each bit is a factor of 2 in power.',
            solution: [
              {
                say: 'In power,',
                tex: r`10\log_{10}2^{0.833}=2.5\ \text{dB}`,
              },
            ],
          },
          {
            ask: `With ${String(k)} receive antennas and MRC, what is the largest rate that fading could still take away?`,
            answer: numeric(awgn(k * snr) - awgn((k - 1) * snr), 'b/s/Hz', 2),
            hint: r`Use $\log_2(1+(K-1)\gamma)\le C\le\log_2(1+K\gamma)$.`,
            solution: [
              {
                say: 'The width of the sandwich at high SNR is',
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
    title: 'Pick the OFDM numbers',
    summary: 'Prefix, symbol length and the window between echo and motion.',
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
          r`An OFDM link samples at ${n(band)} MHz with ${String(size)} subcarriers. The echoes last up to ${String(spread)} µs, and the cyclic prefix is exactly that long.`,
        ],
        parts: [
          {
            ask: 'How long is the useful part of a symbol?',
            answer: numeric(useful, 'µs', 1),
            hint: 'Samples divided by sampling rate.',
            solution: [
              {
                say: 'So',
                tex: r`T_u=\frac{${String(size)}}{${n(band)}\ \text{MHz}}=${n(useful, 1)}\ \mu\text{s}`,
              },
            ],
          },
          {
            ask: 'What share of the time does the prefix waste?',
            answer: numeric(overhead, '', 3),
            hint: r`$T_{cp}/(T_u+T_{cp})$.`,
            solution: [
              {
                say: 'The overhead is',
                tex: r`\frac{${String(spread)}}{${n(useful, 1)}+${String(spread)}}=${n(overhead)}`,
              },
            ],
          },
          {
            ask: `How long must the useful part be to waste at most ${String(100 * target)}%?`,
            answer: numeric(needed, 'µs', 0),
            hint: 'Solve the last expression for the useful length.',
            solution: [
              {
                say: 'Rearrange:',
                tex: r`T_u=T_{cp}\,\frac{1-${n(target)}}{${n(target)}}=${n(needed, 1)}\ \mu\text{s}`,
              },
            ],
          },
          {
            ask: 'Why not make symbols ten times longer still?',
            answer: {
              kind: 'choice',
              options: [
                {
                  text: 'The channel would start to change within one symbol.',
                  right: true,
                  reply: r`The subcarriers then leak into each other. Symbols must stay short compared with the coherence time.`,
                },
                {
                  text: 'The noise power would grow.',
                  reply:
                    'The noise power depends on the bandwidth, which is the same.',
                },
              ],
            },
            hint: 'Think of a moving receiver.',
            solution: [
              {
                say: r`The window is $T_d\ll T_u\ll T_c$.`,
              },
            ],
          },
        ],
      }
    },
  },
]
