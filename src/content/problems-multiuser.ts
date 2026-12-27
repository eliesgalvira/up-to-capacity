import { awgn } from '@/domain/gaussian.ts'
import { bisect, fromDb } from '@/domain/math.ts'
import {
  downlinkFdmaBest,
  downlinkSuperposition,
  onOff,
  rateSplit,
  uplinkFdma,
  uplinkRegion,
} from '@/domain/multiuser.ts'
import type { Problem } from './problem-types.ts'
import { count, n, numeric } from './problems-capacity.ts'

const r = String.raw

export const PART_THREE: ReadonlyArray<Problem> = [
  {
    id: 'near-and-far',
    title: 'A near phone and a far one',
    summary:
      'Corners of the uplink region and the price of splitting the band.',
    lesson: '/uplink',
    part: 3,
    build: (choose) => {
      const s1 = choose([100, 63, 200])
      const s2 = choose([3, 1, 7])
      const region = uplinkRegion(s1, s2)
      const half = uplinkFdma(s1, s2, 0.5)
      const optimal = s1 / (s1 + s2)
      const fair = uplinkFdma(s1, s2, optimal)
      return {
        statement: [
          r`Two phones share the band of one base station. They arrive with SNRs $S_1=${String(s1)}$ and $S_2=${String(s2)}$ (linear), and the noise is Gaussian.`,
        ],
        parts: [
          {
            ask: 'What is the largest sum rate?',
            answer: numeric(region.sum, 'b/s/Hz'),
            hint: 'Treat both phones as one transmitter.',
            solution: [
              {
                say: 'The powers add at the receiver.',
                tex: r`\log_2(1+${String(s1)}+${String(s2)})=${n(region.sum)}`,
              },
            ],
          },
          {
            ask: 'The base station decodes the strong phone first and cancels it. What rate does the strong phone get?',
            answer: numeric(region.b.r1, 'b/s/Hz'),
            hint: 'The weak phone is noise for it.',
            solution: [
              {
                say: 'With interference from phone 2,',
                tex: r`R_1=\log_2\!\left(1+\frac{${String(s1)}}{1+${String(s2)}}\right)=${n(region.b.r1)}`,
              },
              {
                say: r`Phone 2 then gets its full solo rate, $\log_2(${String(1 + s2)})=${n(region.b.r2)}$. The two add up to the largest sum.`,
              },
            ],
          },
          {
            ask: 'If the order is reversed, what is left for the weak phone?',
            answer: numeric(region.a.r2, 'b/s/Hz'),
            hint: 'Now it has the strong one as interference.',
            solution: [
              {
                say: 'It falls to',
                tex: r`R_2=\log_2\!\left(1+\frac{${String(s2)}}{1+${String(s1)}}\right)=${n(region.a.r2)}`,
              },
            ],
          },
          {
            ask: 'What is the largest rate that both phones can have at the same time?',
            answer: numeric(region.symmetric, 'b/s/Hz'),
            hint: 'Three limits apply. Find the one that binds first.',
            solution: [
              {
                say: 'Compare the two solo rates with half of the largest sum.',
                tex: r`\min\big(${n(region.r1Max)},\;${n(region.r2Max)},\;${n(region.sum / 2)}\big)=${n(region.symmetric)}`,
              },
              {
                say: 'The weak phone is at its own limit. The strong one could still go faster.',
              },
            ],
          },
          {
            ask: 'With FDMA and half the band each, what is the sum rate?',
            answer: numeric(half.r1 + half.r2, 'b/s/Hz'),
            hint: 'Each phone puts all its power in half the band, so its SNR doubles.',
            solution: [
              {
                say: 'Add the two halves.',
                tex: r`\tfrac12\log_2(1+${String(2 * s1)})+\tfrac12\log_2(1+${String(2 * s2)})=${n(half.r1)}+${n(half.r2)}=${n(half.r1 + half.r2)}`,
              },
              {
                say: r`FDMA reaches the largest sum only if phone 1 takes ${n(100 * optimal, 1)}% of the band, which leaves phone 2 with ${n(fair.r2)} b/s/Hz.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'equal-rates',
    title: 'Same rate for both, without switching',
    summary: 'Rate splitting to land in the middle of the edge.',
    lesson: '/uplink',
    part: 3,
    build: (choose) => {
      const [s1, s2] = choose([
        [20, 15],
        [30, 18],
        [15, 9],
        [40, 24],
      ])
      const target = awgn(s1 + s2) / 2
      const rest = s2 / (2 ** target - 1) - 1
      const theta = 1 - rest / s1
      const split = rateSplit(s1, s2, theta)
      const root = Math.sqrt(1 + s1 + s2)
      return {
        statement: [
          r`Two users arrive with SNRs $S_1=${String(s1)}$ and $S_2=${String(s2)}$ (linear). The operator wants equal rates and the largest sum rate. User 1 splits its power: a share $\theta$ in a layer decoded first, then user 2 is decoded, and the rest of user 1 is decoded last.`,
        ],
        parts: [
          {
            ask: 'Which rate does each user get?',
            answer: numeric(target, 'b/s/Hz'),
            hint: 'Half of the largest sum rate.',
            solution: [
              {
                say: 'Half of the sum:',
                tex: r`\tfrac12\log_2(1+${String(s1)}+${String(s2)})=\log_2${n(root)}=${n(target)}`,
              },
            ],
          },
          {
            ask: r`Which share $\theta$ gives user 2 that rate?`,
            answer: numeric(theta, '', 3),
            hint: r`User 2 sees the last layer of user 1 as noise: $1+\frac{S_2}{1+(1-\theta)S_1}=${n(root)}$.`,
            solution: [
              {
                say: 'Solve for the power of the last layer.',
                tex: r`(1-\theta)S_1=\frac{${String(s2)}}{${n(root)}-1}-1=${n(rest)}\;\Rightarrow\;\theta=1-\frac{${n(rest)}}{${String(s1)}}=${n(theta, 4)}`,
              },
            ],
          },
          {
            ask: 'What is the rate of the last layer of user 1?',
            answer: numeric(split.last, 'b/s/Hz'),
            hint: 'It is decoded on a clean channel.',
            solution: [
              {
                say: 'No interference is left:',
                tex: r`\log_2(1+${n(rest)})=${n(split.last)}`,
              },
              {
                say: r`The first layer carries ${n(split.first)}, and the two add up to ${n(split.first + split.last)}.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'voice-cell',
    title: 'How many calls fit in the cell?',
    summary: 'A CDMA receiver against one that cancels interference.',
    lesson: '/uplink',
    part: 3,
    build: (choose) => {
      const kbps = choose([10, 12, 8])
      const mhz = choose([1.25, 1, 2])
      const snrDb = choose([-10, -13, -7])
      const snr = fromDb(snrDb)
      const rate = kbps / (mhz * 1000)
      const sinr = 2 ** rate - 1
      const cdma = Math.floor(1 + 1 / sinr - 1 / snr + 1e-9)
      const sic = Math.floor(
        bisect((k) => k * rate - awgn(k * snr), 10, 1e5) + 1e-9,
      )
      return {
        statement: [
          r`Every call needs ${String(kbps)} kbit/s in a shared band of ${n(mhz)} MHz. Power control makes all calls arrive with the same SNR of ${n(snrDb).replace('-', '−')} dB over the full band. Assume ideal codes.`,
        ],
        parts: [
          {
            ask: 'Which SINR does each call need?',
            answer: numeric(sinr, '', 7),
            hint: r`$B\log_2(1+\text{SINR})=R$.`,
            solution: [
              {
                say: 'Invert the capacity formula.',
                tex: r`2^{${String(kbps)}/${String(mhz * 1000)}}-1=${n(sinr, 7)}`,
              },
            ],
          },
          {
            ask: 'If every call treats the others as noise, how many calls fit?',
            answer: count(cdma, 'calls'),
            hint: r`$\frac{P}{N+(K-1)P}\ge\text{SINR}$. Solve for $K$ and round down. Keep all the decimals of the SINR.`,
            solution: [
              {
                say: 'Rearrange, with $P/N$ equal to the SNR.',
                tex: r`K\le1+\frac{1}{\text{SINR}}-\frac{1}{P/N}=1+${n(1 / sinr, 1)}-${n(1 / snr, 1)}\;\Rightarrow\;K=${String(cdma)}`,
              },
            ],
          },
          {
            ask: 'And if the receiver cancels interference perfectly and shares the decoding orders fairly?',
            answer: count(sic, 'calls'),
            hint: r`Only the sum matters: $K\,R/B\le\log_2(1+K\cdot P/N)$. Solve it numerically.`,
            solution: [
              {
                say: r`One fixed order would leave the first call with too little rate. Taking turns among the orders, or decoding all calls jointly, gives everyone the same share of the sum. So only the sum has to fit:`,
                tex: r`${n(rate, 4)}\,K\le\log_2(1+${n(snr, 4)}\,K)\;\Rightarrow\;K=${String(sic)}`,
              },
              {
                say: r`That is ${n(sic / cdma, 1)} times as many. The cancelling receiver has to rebuild hundreds of signals almost perfectly, which is why real systems stay well below it.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'edge-user',
    title: 'Serve the edge user first',
    summary: 'Choose the power split of a two-user downlink.',
    lesson: '/downlink',
    part: 3,
    build: (choose) => {
      const g1 = choose([1000, 300, 100])
      const g2 = choose([1, 3, 2])
      const keep = choose([0.9, 0.8])
      const target = keep * awgn(g2)
      const alpha = ((1 + g2) / 2 ** target - 1) / g2
      const p = downlinkSuperposition(g1, g2, alpha)
      const f = downlinkFdmaBest(g1, g2, target)
      return {
        statement: [
          r`With all the power of the base station, a near user has SNR ${String(g1)} and an edge user has SNR ${String(g2)} (linear). The base station uses superposition coding. The edge user must keep ${String(100 * keep)}% of the rate it would have alone.`,
        ],
        parts: [
          {
            ask: 'Which rate must the edge user get?',
            answer: numeric(target, 'b/s/Hz'),
            hint: 'Its solo rate, scaled.',
            solution: [
              {
                say: 'That is',
                tex: r`${n(keep)}\cdot\log_2(1+${String(g2)})=${n(target)}`,
              },
            ],
          },
          {
            ask: r`What share $\alpha$ of the power can go to the near user?`,
            answer: numeric(alpha, '', 4),
            hint: r`Write $R_2=\log_2\frac{1+\gamma_2}{1+\alpha\gamma_2}$ and solve for $\alpha$.`,
            solution: [
              {
                say: 'The form with a single fraction makes it quick.',
                tex: r`1+\alpha\gamma_2=\frac{1+\gamma_2}{2^{R_2}}=${n((1 + g2) / 2 ** target, 4)}\;\Rightarrow\;\alpha=${n(alpha, 4)}`,
              },
            ],
          },
          {
            ask: 'Which rate does the near user get?',
            answer: numeric(p.r1, 'b/s/Hz'),
            hint: 'It cancels the edge user first.',
            solution: [
              {
                say: 'On a clean channel with its share of the power,',
                tex: r`R_1=\log_2(1+${n(alpha, 4)}\cdot${String(g1)})=${n(p.r1)}`,
              },
              {
                say: r`The best FDMA with the same rate for the edge user would give it ${n(f.r1)} b/s/Hz.`,
              },
            ],
          },
          {
            ask: "Why can the near user decode the edge user's codeword?",
            answer: {
              kind: 'choice',
              options: [
                {
                  text: 'It sees the same mix of signals with less noise.',
                  right: true,
                  reply: r`The ratio $\frac{(1-\alpha)\gamma}{1+\alpha\gamma}$ grows with $\gamma$, so what works at the edge works near the mast.`,
                },
                {
                  text: 'The base station sends it a second copy.',
                  reply: 'There is one signal. Both users receive it.',
                },
              ],
            },
            hint: 'Compare the SINR of that codeword at both users.',
            solution: [
              {
                say: 'The interference-to-signal ratio is the same for both, since both signals share the channel. Only the noise differs.',
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'tunnel-users',
    title: 'Users who come and go',
    summary: 'Multiuser diversity with ON/OFF channels.',
    lesson: '/many-users',
    part: 3,
    build: (choose) => {
      const on = choose([0.25, 0.2, 0.4])
      const users = choose([8, 6, 10])
      const snr = choose([4, 2, 8])
      const o = onOff(snr, users, on)
      const busy = choose([0.99, 0.95])
      const needed = Math.ceil(Math.log(1 - busy) / Math.log(1 - on) - 1e-9)
      return {
        statement: [
          r`${String(users)} phones move through a city. Each has a clear channel, $|h|^2=1$, with probability ${n(on)} and no channel at all otherwise. States are independent and change many times during a codeword, and everybody knows them. The total mean transmit power over noise is $KP/N_0=${String(snr)}$ (linear).`,
        ],
        parts: [
          {
            ask: 'What share of the time can the cell carry data?',
            answer: numeric(o.active, '', 3),
            hint: 'It is idle only when every phone is blocked.',
            solution: [
              {
                say: 'The complement of all blocked:',
                tex: r`a=1-(1-${n(on)})^{${String(users)}}=${n(o.active, 4)}`,
              },
            ],
          },
          {
            ask: 'What is the sum rate if one clear phone transmits at a time?',
            answer: numeric(o.best, 'b/s/Hz'),
            hint: 'The mean power is spent only while the cell is active.',
            solution: [
              {
                say: r`During those moments the SNR is $${String(snr)}/${n(o.active, 4)}=${n(snr / o.active)}$.`,
                tex: r`${n(o.active, 4)}\cdot\log_2(1+${n(snr / o.active)})=${n(o.best)}`,
              },
            ],
          },
          {
            ask: 'What is it with FDMA, each phone using its own band whenever it is clear?',
            answer: numeric(o.fdma, 'b/s/Hz'),
            hint: r`Each band is used a share ${n(on)} of the time.`,
            solution: [
              {
                say: r`Every band behaves the same, with power boosted by $1/${n(on)}$.`,
                tex: r`${n(on)}\cdot\log_2(1+${n(snr / on)})=${n(o.fdma)}`,
              },
            ],
          },
          {
            ask: `How many phones keep the cell busy at least ${String(100 * busy)}% of the time?`,
            answer: count(needed, 'phones'),
            hint: r`$(1-p)^K\le${n(1 - busy)}$.`,
            solution: [
              {
                say: 'Take logarithms and round up.',
                tex: r`K\ge\frac{\ln${n(1 - busy)}}{\ln${n(1 - on)}}=${n(Math.log(1 - busy) / Math.log(1 - on), 2)}\;\Rightarrow\;K=${String(needed)}`,
              },
            ],
          },
        ],
      }
    },
  },
]
