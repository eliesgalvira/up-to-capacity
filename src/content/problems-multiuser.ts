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
    title: 'Asymmetric two-user uplink',
    summary: 'SIC corners, symmetric rate, and FDMA loss.',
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
          r`Two phones transmit on the same band to one base station with received SNRs $S_1=${String(s1)}$ and $S_2=${String(s2)}$ (linear) in white Gaussian noise.`,
        ],
        parts: [
          {
            ask: 'What is the maximum sum rate?',
            answer: numeric(region.sum, 'b/s/Hz'),
            hint: 'Sum capacity matches a single transmitter with combined SNR $S_1+S_2$.',
            solution: [
              {
                say: 'Add both received SNRs:',
                tex: r`\log_2(1+${String(s1)}+${String(s2)})=${n(region.sum)}`,
              },
            ],
          },
          {
            ask: 'With SIC decoding phone 1 first, what rate does phone 1 achieve?',
            answer: numeric(region.b.r1, 'b/s/Hz'),
            hint: 'Phone 1 treats phone 2 as Gaussian noise.',
            solution: [
              {
                say: "Compute phone 1's rate with phone 2 as interference:",
                tex: r`R_1=\log_2\!\left(1+\frac{${String(s1)}}{1+${String(s2)}}\right)=${n(region.b.r1)}`,
              },
              {
                say: r`Phone 2 is then decoded interference-free at $\log_2(${String(1 + s2)})=${n(region.b.r2)}$, hitting the sum capacity.`,
              },
            ],
          },
          {
            ask: 'If the decoding order is reversed, what rate does phone 2 get?',
            answer: numeric(region.a.r2, 'b/s/Hz'),
            hint: 'Phone 2 now treats the strong phone 1 as interference.',
            solution: [
              {
                say: "Compute phone 2's rate under interference from phone 1:",
                tex: r`R_2=\log_2\!\left(1+\frac{${String(s2)}}{1+${String(s1)}}\right)=${n(region.a.r2)}`,
              },
            ],
          },
          {
            ask: 'What is the maximum equal (symmetric) rate both phones can achieve together?',
            answer: numeric(region.symmetric, 'b/s/Hz'),
            hint: 'Take the minimum of the two solo bounds and half the sum capacity.',
            solution: [
              {
                say: 'Check all three constraints:',
                tex: r`\min\big(${n(region.r1Max)},\;${n(region.r2Max)},\;${n(region.sum / 2)}\big)=${n(region.symmetric)}`,
              },
              {
                say: 'Phone 2 hits its single-user cap first; phone 1 can still increase its rate above this value.',
              },
            ],
          },
          {
            ask: r`Under equal-bandwidth FDMA ($a=\frac12$), what is the sum rate?`,
            answer: numeric(half.r1 + half.r2, 'b/s/Hz'),
            hint: "Putting all power in half the band doubles each user's in-band SNR.",
            solution: [
              {
                say: 'Sum both half-band rates:',
                tex: r`\tfrac12\log_2(1+${String(2 * s1)})+\tfrac12\log_2(1+${String(2 * s2)})=${n(half.r1)}+${n(half.r2)}=${n(half.r1 + half.r2)}`,
              },
              {
                say: r`FDMA matches sum capacity only at $a=${n(100 * optimal, 1)}\%$, which leaves phone 2 with only ${n(fair.r2)} b/s/Hz.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'equal-rates',
    title: 'Uplink rate splitting for equal rates',
    summary: r`Choosing $\theta$ for equal rates at sum capacity.`,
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
          r`Two uplink users arrive with SNRs $S_1=${String(s1)}$ and $S_2=${String(s2)}$ (linear). To achieve equal rates at maximum sum capacity without time sharing, user 1 splits its power into layer 1 (fraction $\theta$, decoded first) and layer 2 (fraction $1-\theta$, decoded after user 2).`,
        ],
        parts: [
          {
            ask: 'What equal rate does each user achieve?',
            answer: numeric(target, 'b/s/Hz'),
            hint: 'Take half of the sum capacity.',
            solution: [
              {
                say: 'Compute half of the sum capacity:',
                tex: r`\tfrac12\log_2(1+${String(s1)}+${String(s2)})=\log_2${n(root)}=${n(target)}`,
              },
            ],
          },
          {
            ask: r`What power fraction $\theta$ gives user 2 that rate?`,
            answer: numeric(theta, '', 3),
            hint: r`User 2 sees layer 2 of user 1 as noise: $1+\frac{S_2}{1+(1-\theta)S_1}=${n(root)}$.`,
            solution: [
              {
                say: 'Solve for layer-2 power $(1-\\theta)S_1$, then $\\theta$:',
                tex: r`(1-\theta)S_1=\frac{${String(s2)}}{${n(root)}-1}-1=${n(rest)}\;\Rightarrow\;\theta=1-\frac{${n(rest)}}{${String(s1)}}=${n(theta, 4)}`,
              },
            ],
          },
          {
            ask: "What is the rate of user 1's second layer?",
            answer: numeric(split.last, 'b/s/Hz'),
            hint: 'Layer 2 is decoded last with zero interference.',
            solution: [
              {
                say: 'Evaluate the interference-free rate of layer 2:',
                tex: r`\log_2(1+${n(rest)})=${n(split.last)}`,
              },
              {
                say: r`Layer 1 carries ${n(split.first)} b/s/Hz, summing to ${n(split.first + split.last)} b/s/Hz for user 1.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'voice-cell',
    title: 'Voice capacity of a CDMA cell',
    summary:
      'Treating interference as noise vs. successive interference cancellation.',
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
          r`Each voice call requires ${String(kbps)} kbit/s in a shared ${n(mhz)} MHz band. Power control equalizes every call's received SNR to ${n(snrDb).replace('-', '−')} dB across the full band. Assume capacity-achieving codes.`,
        ],
        parts: [
          {
            ask: 'What SINR does each call require?',
            answer: numeric(sinr, '', 7),
            hint: r`Solve $B\log_2(1+\text{SINR})=R$ for SINR.`,
            solution: [
              {
                say: 'Invert the AWGN capacity formula:',
                tex: r`2^{${String(kbps)}/${String(mhz * 1000)}}-1=${n(sinr, 7)}`,
              },
            ],
          },
          {
            ask: 'Treating all other calls as noise, how many calls fit in the cell?',
            answer: count(cdma, 'calls'),
            hint: r`Solve $\frac{P}{N+(K-1)P}\ge\text{SINR}$ for $K$ and round down (keep full precision in SINR).`,
            solution: [
              {
                say: 'Rearrange with $P/N$ equal to the linear SNR:',
                tex: r`K\le1+\frac{1}{\text{SINR}}-\frac{1}{P/N}=1+${n(1 / sinr, 1)}-${n(1 / snr, 1)}\;\Rightarrow\;K=${String(cdma)}`,
              },
            ],
          },
          {
            ask: 'With ideal SIC and fair sharing of decoding orders, how many calls fit?',
            answer: count(sic, 'calls'),
            hint: r`Solve the sum-rate bound $K\,R/B\le\log_2(1+K\cdot P/N)$ numerically.`,
            solution: [
              {
                say: r`Sharing decoding orders (or joint decoding) gives every call an equal fraction of the sum capacity, so only the total rate must fit:`,
                tex: r`${n(rate, 4)}\,K\le\log_2(1+${n(snr, 4)}\,K)\;\Rightarrow\;K=${String(sic)}`,
              },
              {
                say: r`That is ${n(sic / cdma, 1)}× more calls, though canceling hundreds of signals without error propagation is difficult in practice.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'edge-user',
    title: 'Two-user downlink power split',
    summary:
      'Superposition coding vs. FDMA for a near user and cell-edge user.',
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
          r`At full base-station power, a near user has SNR $\gamma_1=${String(g1)}$ and a cell-edge user has SNR $\gamma_2=${String(g2)}$ (linear). Under superposition coding, the edge user must keep ${String(100 * keep)}% of its solo rate.`,
        ],
        parts: [
          {
            ask: 'What rate must the edge user achieve?',
            answer: numeric(target, 'b/s/Hz'),
            hint: "Scale the edge user's single-user capacity.",
            solution: [
              {
                say: 'Multiply single-user capacity by the required fraction:',
                tex: r`${n(keep)}\cdot\log_2(1+${String(g2)})=${n(target)}`,
              },
            ],
          },
          {
            ask: r`What power fraction $\alpha$ can be allocated to the near user?`,
            answer: numeric(alpha, '', 4),
            hint: r`Rewrite $R_2=\log_2\frac{1+\gamma_2}{1+\alpha\gamma_2}$ and solve for $\alpha$.`,
            solution: [
              {
                say: 'Solve the single-fraction form for $\\alpha$:',
                tex: r`1+\alpha\gamma_2=\frac{1+\gamma_2}{2^{R_2}}=${n((1 + g2) / 2 ** target, 4)}\;\Rightarrow\;\alpha=${n(alpha, 4)}`,
              },
            ],
          },
          {
            ask: 'What rate does the near user achieve?',
            answer: numeric(p.r1, 'b/s/Hz'),
            hint: "The near user cancels the edge user's codeword first.",
            solution: [
              {
                say: 'After cancellation, the near user sees a clean channel with power fraction $\\alpha$:',
                tex: r`R_1=\log_2(1+${n(alpha, 4)}\cdot${String(g1)})=${n(p.r1)}`,
              },
              {
                say: r`Best FDMA at the same edge-user rate would give the near user only ${n(f.r1)} b/s/Hz.`,
              },
            ],
          },
          {
            ask: "Why is the near user guaranteed to decode the edge user's codeword?",
            answer: {
              kind: 'choice',
              options: [
                {
                  text: 'It receives the same signal mixture with higher SNR.',
                  right: true,
                  reply: r`Since $\frac{(1-\alpha)\gamma}{1+\alpha\gamma}$ increases with $\gamma$, any rate decodable at $\gamma_2$ is also decodable at $\gamma_1>\gamma_2$.`,
                },
                {
                  text: 'The base station sends it a separate copy.',
                  reply: 'Both users receive the exact same broadcast signal.',
                },
              ],
            },
            hint: "Compare the SINR of the edge user's codeword at both receivers.",
            solution: [
              {
                say: 'Both streams experience the same channel gain at each receiver, so higher $\\gamma$ strictly lowers the relative noise floor.',
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'tunnel-users',
    title: 'Multiuser diversity with ON/OFF users',
    summary:
      'Opportunistic scheduling vs. FDMA on independent ON/OFF channels.',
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
          r`${String(users)} phones move through a city. Each independently has $|h|^2=1$ (ON) with probability ${n(on)} and $|h|^2=0$ (OFF) otherwise. States vary rapidly across a codeword with full CSIT, and total mean transmit SNR is $KP/N_0=${String(snr)}$ (linear).`,
        ],
        parts: [
          {
            ask: 'What fraction of the time is at least one phone ON?',
            answer: numeric(o.active, '', 3),
            hint: 'Take the complement of all phones being OFF.',
            solution: [
              {
                say: 'Compute the probability that at least one channel is ON:',
                tex: r`a=1-(1-${n(on)})^{${String(users)}}=${n(o.active, 4)}`,
              },
            ],
          },
          {
            ask: 'What is the sum rate when one ON phone is scheduled per active slot?',
            answer: numeric(o.best, 'b/s/Hz'),
            hint: 'The average power budget concentrates into the active fraction $a$.',
            solution: [
              {
                say: r`During active slots, transmit SNR boosts to $${String(snr)}/${n(o.active, 4)}=${n(snr / o.active)}$:`,
                tex: r`${n(o.active, 4)}\cdot\log_2(1+${n(snr / o.active)})=${n(o.best)}`,
              },
            ],
          },
          {
            ask: 'What is the sum rate under FDMA, where each phone transmits on its own subband whenever it is ON?',
            answer: numeric(o.fdma, 'b/s/Hz'),
            hint: r`Each subband is active a fraction ${n(on)} of the time.`,
            solution: [
              {
                say: r`Each subband sees power boost $1/${n(on)}$ during its active fraction:`,
                tex: r`${n(on)}\cdot\log_2(1+${n(snr / on)})=${n(o.fdma)}`,
              },
            ],
          },
          {
            ask: `How many phones are needed to keep the cell active at least ${String(100 * busy)}% of the time?`,
            answer: count(needed, 'phones'),
            hint: r`Solve $(1-p)^K\le${n(1 - busy)}$ and round up.`,
            solution: [
              {
                say: 'Take logarithms and round up:',
                tex: r`K\ge\frac{\ln${n(1 - busy)}}{\ln${n(1 - on)}}=${n(Math.log(1 - busy) / Math.log(1 - on), 2)}\;\Rightarrow\;K=${String(needed)}`,
              },
            ],
          },
        ],
      }
    },
  },
]
