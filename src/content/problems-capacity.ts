import { bscCapacity } from '@/domain/coding.ts'
import {
  cascadeFlip,
  mutualInformation,
  zCapacity,
  zChannel,
} from '@/domain/dmc.ts'
import { divergence, entropy, jointEntropies } from '@/domain/entropy.ts'
import {
  awgnBandwidth,
  bpskHard,
  minEbN0,
  widebandLimit,
} from '@/domain/gaussian.ts'
import { bisect, F, fromDb, Q, sum, toDb } from '@/domain/math.ts'
import { svd2 } from '@/domain/mimo.ts'
import { blockRate } from '@/domain/source.ts'
import { uniformRate, waterfill } from '@/domain/waterfill.ts'
import type { Problem, ProblemPart } from './problem-types.ts'

const r = String.raw

/** Decimal for LaTeX, trailing zeros removed. */
export function n(x: number, digits = 3): string {
  return String(Number(x.toFixed(digits)))
}

export function count(value: number, unit: string): ProblemPart['answer'] {
  return { kind: 'number', value, unit, digits: 0, whole: true }
}

export function numeric(
  value: number,
  unit: string,
  digits = 3,
): ProblemPart['answer'] {
  return { kind: 'number', value, unit, digits }
}

export const PART_ONE: ReadonlyArray<Problem> = [
  {
    id: 'umbrella',
    title: 'Umbrellas and rain',
    summary: 'Joint entropy and mutual information between two binary events.',
    lesson: '/entropy',
    part: 1,
    build: (choose) => {
      const rain = choose([0.25, 0.5, 0.2, 0.4])
      const wet = choose([0.8, 0.9, 0.75])
      const dry = choose([0.2, 0.1, 0.25])
      const e = jointEntropies([
        [(1 - rain) * (1 - dry), (1 - rain) * dry],
        [rain * (1 - wet), rain * wet],
      ])
      const py = rain * wet + (1 - rain) * dry
      const randomness = rain * F(wet) + (1 - rain) * F(dry)
      return {
        statement: [
          r`In a town it rains with probability ${n(rain)}. Your neighbor carries an umbrella with probability ${n(wet)} when it rains and ${n(dry)} when it does not. Let $X$ indicate rain and $Y$ indicate an umbrella.`,
        ],
        parts: [
          {
            ask: r`What is $H(X)$?`,
            answer: numeric(e.hx, 'bits'),
            hint: r`$X$ is binary, so evaluate $F(p)$.`,
            solution: [
              {
                say: 'Apply the binary entropy function directly:',
                tex: r`H(X)=F(${n(rain)})=${n(e.hx)}\ \text{bits}`,
              },
            ],
          },
          {
            ask: r`What is $H(Y|X)$, the uncertainty about the umbrella given the weather?`,
            answer: numeric(randomness, 'bits'),
            hint: r`Weight the two conditional binary entropies by $\Pr(X=1)$ and $\Pr(X=0)$.`,
            solution: [
              {
                say: 'Average the conditional entropy over both weather states:',
                tex: r`H(Y|X)=${n(rain)}\,F(${n(wet)})+${n(1 - rain)}\,F(${n(dry)})=${n(randomness)}`,
              },
            ],
          },
          {
            ask: r`How many bits about the weather do you learn by observing $Y$?`,
            answer: numeric(e.mi, 'bits'),
            hint: r`Use $I(X;Y)=H(Y)-H(Y|X)$ after finding $\Pr(Y=1)$.`,
            solution: [
              {
                say: 'Find the marginal probability of an umbrella:',
                tex: r`\Pr(Y=1)=${n(rain)}\cdot${n(wet)}+${n(1 - rain)}\cdot${n(dry)}=${n(py)}`,
              },
              {
                say: 'Subtract $H(Y|X)$ from $H(Y)$:',
                tex: r`I(X;Y)=F(${n(py)})-${n(randomness)}=${n(e.hy)}-${n(randomness)}=${n(e.mi)}\ \text{bits}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'wrong-codebook',
    title: 'Mismatched codebook',
    summary:
      'Extra bits spent by a mismatched code, measured via KL divergence.',
    lesson: '/compression',
    part: 1,
    build: (choose) => {
      const p = [0.5, 0.25, 0.125, 0.125]
      const lengths = choose([
        [3, 3, 2, 1],
        [2, 1, 3, 3],
        [2, 3, 1, 3],
      ])
      const q = lengths.map((l) => 2 ** -l)
      const h = entropy(p)
      const used = sum(p.map((x, i) => x * (lengths[i] ?? 0)))
      const d = divergence(p, q)
      return {
        statement: [
          r`A sensor reports four states with probabilities $\frac12,\frac14,\frac18,\frac18$. By mistake it uses another model's prefix code with codeword lengths ${lengths.join(', ')}.`,
        ],
        parts: [
          {
            ask: 'What is the average length in bits per report?',
            answer: numeric(used, 'bits/report'),
            hint: 'Average the codeword lengths under the true probabilities.',
            solution: [
              {
                say: 'Compute the expected codeword length:',
                tex: r`\bar L=\tfrac12\cdot${lengths[0] ?? 0}+\tfrac14\cdot${lengths[1] ?? 0}+\tfrac18\cdot${lengths[2] ?? 0}+\tfrac18\cdot${lengths[3] ?? 0}=${n(used)}`,
              },
            ],
          },
          {
            ask: 'What is the minimum average length achievable by an optimal code?',
            answer: numeric(h, 'bits/report'),
            hint: r`Every probability is a power of $\frac12$.`,
            solution: [
              {
                say: r`Lengths $\log_2(1/p_i)=1,2,3,3$ match the entropy exactly:`,
                tex: r`H=\tfrac12\cdot1+\tfrac14\cdot2+2\cdot\tfrac18\cdot3=${n(h)}`,
              },
            ],
          },
          {
            ask: r`The shipped code is optimal for a distribution $q$. What is $D(p\,\|\,q)$?`,
            answer: numeric(d, 'bits'),
            hint: r`Since the code meets Kraft with equality, $q_i=2^{-\ell_i}$ and $\bar L = H(p)+D(p\,\|\,q)$.`,
            solution: [
              {
                say: r`Subtract the entropy from the actual average length:`,
                tex: r`D(p\|q)=${n(used)}-${n(h)}=${n(d)}\ \text{bits}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'pairs',
    title: 'Huffman coding on symbol pairs',
    summary:
      'Block length 2 and the threshold where pair coding stops helping.',
    lesson: '/compression',
    part: 1,
    build: (choose) => {
      const p = choose([0.2, 0.1, 0.15, 0.25, 0.3])
      const q = 1 - p
      const rate = blockRate(p, 2)
      return {
        statement: [
          r`A memoryless binary source emits 1 with probability $p=${n(p)}$. You group symbols into pairs and build a Huffman code for the four pairs.`,
        ],
        parts: [
          {
            ask: 'How many bits per source symbol does the pair code use?',
            answer: numeric(rate, 'bits/symbol'),
            hint: r`The four pairs have probabilities $q^2,\;pq,\;pq,\;p^2$ where $q=1-p$. Divide the average pair length by 2.`,
            solution: [
              {
                say: 'Merging the two rarest pairs twice yields lengths 1, 2, 3, 3:',
                tex: r`\bar L=1\cdot${n(q * q, 4)}+2\cdot${n(p * q, 4)}+3\cdot(${n(p * q, 4)}+${n(p * p, 4)})=${n(2 * rate, 4)}`,
              },
              {
                say: 'Divide by 2 to get bits per source symbol:',
                tex: r`\bar L/2=${n(rate, 4)}`,
              },
            ],
          },
          {
            ask: 'What is the lowest rate achievable by any lossless code?',
            answer: numeric(F(p), 'bits/symbol'),
            hint: 'Use the source coding theorem.',
            solution: [
              {
                say: 'The lossless limit is the source entropy:',
                tex: r`F(${n(p)})=${n(F(p), 4)}`,
              },
            ],
          },
          {
            ask: r`At what $p < \frac12$ does the optimal pair code reach 1 bit per symbol?`,
            answer: numeric((3 - Math.sqrt(5)) / 2, '', 3),
            hint: r`After the first merge the weights are $q^2$, $pq$, and $p$. The 1-bit codeword for $q^2$ survives only while $q^2 > p$.`,
            solution: [
              {
                say: r`Merging $pq$ and $p^2$ forms a node of weight $p$. When $q^2>p$, the most probable pair gets a 1-bit codeword; when $q^2\le p$, the next merge joins $q^2$ and $pq$, giving all four pairs length 2.`,
              },
              {
                say: 'Set the two weights equal:',
                tex: r`(1-p)^2=p\;\Rightarrow\;p=\frac{3-\sqrt5}{2}=0.382`,
              },
              {
                say: r`At $p=0.382$, the 1-2-3-3 formula also evaluates to $\bar L=2$, so the rate transitions continuously.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'typical-count',
    title: 'Counting typical sequences',
    summary: 'Size and probability of the typical set via AEP.',
    lesson: '/compression',
    part: 1,
    build: (choose) => {
      const p = choose([0.1, 0.2, 0.05, 0.11])
      const length = choose([1000, 2000, 5000])
      const h = F(p)
      return {
        statement: [
          r`A fax page consists of ${String(length)} independent pixels, each black with probability ${n(p)}.`,
        ],
        parts: [
          {
            ask: r`There are roughly $2^m$ typical pages. What is $m$?`,
            answer: numeric(length * h, '', 0),
            hint: r`AEP gives roughly $2^{NH(X)}$ typical sequences.`,
            solution: [
              {
                say: 'Multiply block length by binary entropy:',
                tex: r`m=NH=${String(length)}\cdot${n(h, 4)}=${n(length * h, 0)}`,
              },
            ],
          },
          {
            ask: r`Typical pages make up roughly a fraction $2^{-s}$ of all possible pages. What is $s$?`,
            answer: numeric(length * (1 - h), '', 0),
            hint: r`There are $2^N$ total binary pages.`,
            solution: [
              {
                say: 'Take the ratio of typical pages to all pages:',
                tex: r`\frac{2^{NH}}{2^{N}}=2^{-N(1-H)}\;\Rightarrow\;s=${String(length)}\cdot(1-${n(h, 4)})=${n(length * (1 - h), 0)}`,
              },
            ],
          },
          {
            ask: 'Which single page has the highest probability?',
            answer: {
              kind: 'choice',
              options: [
                {
                  text: 'The all-white page, and it is not typical.',
                  right: true,
                  reply: r`White is more likely than black at every pixel, so all-white has the highest individual probability. Typical pages have about ${n(length * p, 0)} black pixels and are so numerous that they carry nearly all the probability mass.`,
                },
                {
                  text: r`Any page with ${n(length * p, 0)} black pixels.`,
                  reply:
                    'Those pages are typical, yet each individual one is less likely than the all-white page because every black pixel lowers the product.',
                },
                {
                  text: 'All pages are equally likely.',
                  reply:
                    'Typical sequences have approximately equal probabilities; atypical sequences can be much more or much less likely.',
                },
              ],
            },
            hint: 'Compare the probability of one white pixel to one black pixel.',
            solution: [
              {
                say: r`The all-white page has probability $${n(1 - p)}^{${String(length)}}$. Flipping any pixel to black multiplies that probability by $${n(p)}/${n(1 - p)} < 1$.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'fragile-ones',
    title: 'Z-channel capacity',
    summary: 'Uniform input, optimal input, and the high-loss limit.',
    lesson: '/channels',
    part: 1,
    build: (choose) => {
      const p = choose([0.5, 0.25, 0.2, 0.4])
      const even = mutualInformation(zChannel(p), [0.5, 0.5])
      const c = zCapacity(p)
      return {
        statement: [
          r`An optical link sends a light pulse for 1 and darkness for 0. Darkness always arrives as 0; a pulse is missed with probability $p=${n(p)}$ and read as 0.`,
        ],
        parts: [
          {
            ask: 'What is $I(X;Y)$ when 0 and 1 are sent equally often?',
            answer: numeric(even, 'bits/use'),
            hint: r`Use $I=H(Y)-H(Y|X)$; only input 1 has nonzero row entropy.`,
            solution: [
              {
                say: r`A pulse arrives with probability $\frac12(1-p)=${n(0.5 * (1 - p), 4)}$:`,
                tex: r`I=F(${n(0.5 * (1 - p), 4)})-\tfrac12F(${n(p)})=${n(even, 4)}`,
              },
            ],
          },
          {
            ask: 'What is the channel capacity?',
            answer: numeric(c.capacity, 'bits/use'),
            hint: r`Express $I$ as a function of $s=\Pr(Y=1)$ and maximize.`,
            solution: [
              {
                say: r`With $s=q(1-p)$ and $k=F(p)/(1-p)=${n(F(p) / (1 - p), 4)}$, $I=F(s)-ks$. Setting the derivative to zero gives $\log_2\frac{1-s}{s}=k$ and:`,
                tex: r`C=\log_2(1+2^{-k})=${n(c.capacity, 4)}`,
              },
            ],
          },
          {
            ask: 'What fraction of transmitted symbols should be pulses to reach capacity?',
            answer: numeric(c.noisyShare, '', 3),
            hint: r`Compute $q=s/(1-p)$ using $s$ from the previous part.`,
            solution: [
              {
                say: 'Solve for the optimal input probability $q$:',
                tex: r`s=\frac{1}{1+2^{k}}=${n(c.noisyShare * (1 - p), 4)},\qquad q=\frac{s}{1-p}=${n(c.noisyShare, 4)}`,
              },
            ],
          },
          {
            ask: r`As $p\to 1$, what does the optimal fraction of pulses approach?`,
            answer: {
              kind: 'choice',
              options: [
                {
                  text: r`$1/e\approx0.37$`,
                  right: true,
                  reply: r`Near $p=1$, $k\approx\log_2 e+\log_2\frac1{1-p}$, so $2^k\approx\frac{e}{1-p}$ and $q\to\frac1e$.`,
                },
                {
                  text: '0, because pulses almost never arrive',
                  reply:
                    'Sending no pulses fixes the output at 0 and conveys zero information. Each surviving pulse carries many bits.',
                },
                {
                  text: r`$\frac12$, like a symmetric channel`,
                  reply:
                    'The Z-channel becomes more asymmetric as $p$ approaches 1.',
                },
              ],
            },
            hint: r`Expand $F(p)/(1-p)$ for $p$ close to 1.`,
            solution: [
              {
                say: r`Let $\epsilon=1-p$. Then $F(p)\approx\epsilon\log_2\frac{e}{\epsilon}$, so $k\approx\log_2\frac e\epsilon$ and:`,
                tex: r`q=\frac{1}{\epsilon(1+2^k)}\to\frac{1}{\epsilon\cdot e/\epsilon}=\frac1e`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'four-phases',
    title: 'Four-phase slip channel',
    summary: 'Capacity of a symmetric channel vs. restricting to two phases.',
    lesson: '/channels',
    part: 1,
    build: (choose) => {
      const p = choose([0.1, 0.2, 0.05, 0.15])
      const four = 2 - F(p) - p
      return {
        statement: [
          r`A QPSK link uses four phases, 0 to 3. Each symbol arrives intact with probability ${n(1 - p)}, or slips to either adjacent phase on the circle with probability ${n(p / 2, 4)} each.`,
        ],
        parts: [
          {
            ask: 'What is the capacity using all four phases?',
            answer: numeric(four, 'bits/use'),
            hint: r`The channel is symmetric: $C=\log_2 4 - H(\text{row})$. Apply the grouping property to one row.`,
            solution: [
              {
                say: 'Use the grouping property on a row (slipped or not, then which direction):',
                tex: r`H(${n(1 - p)},${n(p / 2, 4)},${n(p / 2, 4)})=F(${n(p)})+${n(p)}\cdot1=${n(F(p) + p, 4)}`,
              },
              {
                say: r`Subtract from $\log_2 4 = 2$ bits:`,
                tex: r`C=2-${n(F(p) + p, 4)}=${n(four, 4)}`,
              },
            ],
          },
          {
            ask: 'If you restrict the transmitter to opposite phases 0 and 2, what is the capacity?',
            answer: numeric(1 - p, 'bits/use'),
            hint: r`Phases 1 and 3 are equally likely under either input. What kind of channel is that?`,
            solution: [
              {
                say: r`Receiving 1 or 3 gives zero information about whether 0 or 2 was sent, acting as an erasure with probability $p$ (a BEC):`,
                tex: r`C=1-p=${n(1 - p)}`,
              },
            ],
          },
          {
            ask: r`At what slip probability $p$ do both designs have the same capacity?`,
            answer: numeric(0.5, '', 2),
            hint: 'Subtract the two capacities.',
            solution: [
              {
                say: 'The difference equals the capacity of a BSC:',
                tex: r`\big(2-F(p)-p\big)-(1-p)=1-F(p)=0\iff p=\tfrac12`,
              },
              {
                say: 'For every other $p$, using all four phases yields strictly higher capacity.',
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'spare-symbol',
    title: 'Adding a clean symbol to a BSC',
    summary: 'Switched-channel capacity with a noiseless third symbol.',
    lesson: '/channels',
    part: 1,
    build: (choose) => {
      const p = choose([0.11, 0.2, 0.05, 0.3])
      const c1 = bscCapacity(p)
      const c = Math.log2(2 ** c1 + 1)
      return {
        statement: [
          r`A transmitter can send +1 or −1, which flip into each other with probability $p=${n(p)}$, or stay silent. The receiver always recognizes silence without error.`,
        ],
        parts: [
          {
            ask: r`What is the capacity without using silence?`,
            answer: numeric(c1, 'bits/use'),
            hint: 'Without silence, the channel is a standard BSC.',
            solution: [
              { say: 'BSC capacity:', tex: r`C_1=1-F(${n(p)})=${n(c1, 4)}` },
            ],
          },
          {
            ask: 'What is the capacity with silence included?',
            answer: numeric(c, 'bits/use'),
            hint: r`Treat this as switching between the BSC ($C_1$) and a 1-symbol channel ($C_2=0$), or maximize $F(a)+a\,C_1$.`,
            solution: [
              {
                say: r`Sending $\pm 1$ with probability $a$ gives $I=F(a)+a\,C_1$. Maximizing over $a$ gives the switched-channel formula:`,
                tex: r`C=\log_2\!\big(2^{C_1}+2^{0}\big)=\log_2(${n(2 ** c1, 4)}+1)=${n(c, 4)}`,
              },
            ],
          },
          {
            ask: 'What fraction of the time should the transmitter stay silent?',
            answer: numeric(1 / (2 ** c1 + 1), '', 3),
            hint: r`Evaluate $1-a$ from the switched-channel optimum.`,
            solution: [
              {
                say: 'The optimal probability of silence is:',
                tex: r`1-a=\frac{1}{2^{C_1}+1}=${n(1 / (2 ** c1 + 1), 4)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'relay-chain',
    title: 'Cascaded relays',
    summary: 'Forwarding raw bits vs. decode-and-forward across hops.',
    lesson: '/channels',
    part: 1,
    build: (choose) => {
      const p = choose([0.05, 0.02, 0.1, 0.03])
      const hops = choose([3, 4, 5])
      const flip = cascadeFlip(p, hops)
      return {
        statement: [
          r`A bit crosses ${String(hops)} independent radio hops, each flipping it with probability ${n(p)}.`,
        ],
        parts: [
          {
            ask: 'If every relay simply forwards its received bit, what is the end-to-end flip probability?',
            answer: numeric(flip, '', 4),
            hint: r`The factor $1-2p$ multiplies across hops.`,
            solution: [
              {
                say: 'An odd number of flips causes an end-to-end error:',
                tex: r`p_{\text{end}}=\tfrac12\big(1-(1-2p)^{${String(hops)}}\big)=\tfrac12\big(1-${n(1 - 2 * p)}^{${String(hops)}}\big)=${n(flip, 4)}`,
              },
            ],
          },
          {
            ask: 'What is the capacity of that raw-forwarding chain?',
            answer: numeric(bscCapacity(flip), 'bits/use'),
            hint: 'A cascade of BSCs is an equivalent BSC with flip probability $p_{\\text{end}}$.',
            solution: [
              {
                say: 'Plug $p_{\\text{end}}$ into the BSC capacity formula:',
                tex: r`C=1-F(${n(flip, 4)})=${n(bscCapacity(flip), 4)}`,
              },
            ],
          },
          {
            ask: 'What is the capacity if every relay decodes and re-encodes long codewords?',
            answer: numeric(bscCapacity(p), 'bits/use'),
            hint: 'For a fixed number of hops, long codes keep end-to-end error arbitrarily small below single-hop capacity.',
            solution: [
              {
                say: 'At any rate below single-hop capacity, every relay recovers the message reliably:',
                tex: r`C=1-F(${n(p)})=${n(bscCapacity(p), 4)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'camera-link',
    title: 'Drone camera link',
    summary:
      'Applying the channel coding theorem and Fano bound to a link budget.',
    lesson: '/coding-theorem',
    part: 1,
    build: (choose) => {
      const p = choose([0.05, 0.08, 0.1, 0.03])
      const rate = choose([900, 850, 950])
      const uses = 1000
      const c = bscCapacity(p)
      const share = rate / uses
      const floor = bisect((b) => share * (1 - F(b)) - c, 1e-6, 0.5)
      return {
        statement: [
          r`A drone radio transmits 1000 binary symbols per millisecond over a BSC with flip probability $p=${n(p)}$. A compressed camera stream produces ${String(rate)} kbit/s of uniform, independent bits.`,
        ],
        parts: [
          {
            ask: 'What is the radio capacity in kbit/s?',
            answer: numeric(1000 * c, 'kbit/s', 0),
            hint: '1000 symbols/ms equals 1000 ksym/s.',
            solution: [
              {
                say: 'Multiply capacity per use by symbol rate:',
                tex: r`C=(1-F(${n(p)}))\cdot1000=${n(1000 * c, 0)}\ \text{kbit/s}`,
              },
            ],
          },
          {
            ask: 'Can a strong enough code deliver the stream reliably (with arbitrarily small error)?',
            answer: {
              kind: 'choice',
              options: [
                {
                  text: 'No, for any code',
                  right: true,
                  reply: r`Since $R > C$, the converse guarantees that error probability stays bounded away from zero for every code and block length.`,
                },
                {
                  text: 'Yes, with a long enough block code',
                  reply:
                    'Longer blocks drive error to zero only when $R < C$. Above capacity they drive packet error toward 1.',
                },
                {
                  text: 'Yes, if feedback is added',
                  reply:
                    'Feedback does not increase the capacity of a memoryless channel.',
                },
              ],
            },
            hint: 'Compare the source bit rate $R$ with the radio capacity $C$.',
            solution: [
              {
                say: r`Because $R=${String(rate)}$ kbit/s exceeds $C=${n(1000 * c, 0)}$ kbit/s, reliable transmission is impossible.`,
              },
            ],
          },
          {
            ask: 'If transmitted anyway, what is the lowest theoretically possible bit error rate?',
            answer: numeric(floor, '', 4),
            hint: r`Solve $R\,(1-F(P_b))=C$ for $P_b$ numerically or using the Fano plot in lesson 4.`,
            solution: [
              {
                say: 'Apply the per-bit Fano bound:',
                tex: r`1-F(P_b)=\frac{C}{R}=${n(c / share, 4)}\;\Rightarrow\;F(P_b)=${n(1 - c / share, 4)}`,
              },
              {
                say: 'Invert the binary entropy function:',
                tex: r`P_b\approx${n(floor, 4)}`,
              },
            ],
          },
          {
            ask: 'What asymptotic symbol-rate threshold (in thousand symbols/s) is required for reliable transmission?',
            answer: numeric(rate / c, 'ksym/s', 0),
            hint: r`Set the required bit rate equal to the channel capacity in kbit/s.`,
            solution: [
              {
                say: 'Divide the bit rate by capacity per symbol:',
                tex: r`\frac{${String(rate)}}{${n(c, 4)}}=${n(rate / c, 0)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'probe-downlink',
    title: 'Small satellite downlink',
    summary:
      'AWGN capacity, doubling bandwidth, wideband limit, and $E_b/N_0$.',
    lesson: '/gaussian',
    part: 1,
    build: (choose) => {
      const power = choose([2, 4, 1, 3])
      const b = choose([1, 2, 0.5])
      const snr = power / b
      const c = awgnBandwidth(power, b)
      const wide = awgnBandwidth(power, 2 * b)
      const limit = widebandLimit(power)
      const ebn0 = minEbN0(c / b)
      return {
        statement: [
          r`A satellite signal arrives with $P/N_0=${n(power)}$ MHz over a passband of $B=${n(b)}$ MHz in white Gaussian noise.`,
        ],
        parts: [
          {
            ask: 'What is the capacity?',
            answer: numeric(c, 'Mbit/s'),
            hint: r`Use $C=B\log_2(1+\frac{P}{N_0B})$.`,
            solution: [
              {
                say: r`The SNR is $P/(N_0B)=${n(snr)}$:`,
                tex: r`C=${n(b)}\log_2(1+${n(snr)})=${n(c)}\ \text{Mbit/s}`,
              },
            ],
          },
          {
            ask: 'If bandwidth doubles while $P/N_0$ stays fixed, what is the new capacity?',
            answer: numeric(wide, 'Mbit/s'),
            hint: 'Doubling $B$ also doubles total noise power $N_0 B$, halving SNR.',
            solution: [
              {
                say: r`The SNR halves to ${n(snr / 2)}:`,
                tex: r`C=${n(2 * b)}\log_2(1+${n(snr / 2)})=${n(wide)}\ \text{Mbit/s}`,
              },
            ],
          },
          {
            ask: 'What is the capacity in the limit of infinite bandwidth?',
            answer: numeric(limit, 'Mbit/s'),
            hint: r`Take $B\to\infty$ using $\ln(1+x)\approx x$.`,
            solution: [
              {
                say: 'Evaluate the wideband limit:',
                tex: r`\frac{P}{N_0\ln2}=\frac{${n(power)}}{\ln2}=${n(limit)}\ \text{Mbit/s}`,
              },
            ],
          },
          {
            ask: r`Operating at capacity in the original band, what is $E_b/N_0$ in dB?`,
            answer: numeric(toDb(ebn0), 'dB', 2),
            hint: r`Use $\frac{E_b}{N_0}=\frac{P/N_0}{R}$.`,
            solution: [
              {
                say: 'Divide $P/N_0$ by the bit rate $C$:',
                tex: r`\EbN=\frac{${n(power)}}{${n(c)}}=${n(ebn0)}=${n(toDb(ebn0), 2)}\ \text{dB}`,
              },
              {
                say: r`As required by theory, this lies above the −1.59 dB Shannon limit.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'sign-only',
    title: 'Hard-decision BPSK receiver',
    summary:
      'Quantifying the capacity loss of keeping only the sign of each sample.',
    lesson: '/gaussian',
    part: 1,
    build: (choose) => {
      const amplitude = choose([1, 1.5, 2, 1.2])
      const snr = amplitude ** 2
      const p = Q(amplitude)
      const hard = bpskHard(snr)
      const full = 0.5 * Math.log2(1 + snr)
      return {
        statement: [
          r`A receiver samples a real BPSK signal $\pm A$ in Gaussian noise with standard deviation $\sigma=A/${n(amplitude)}$ and keeps only the sign of each sample. Use $Q(${n(amplitude)})=${n(p, 4)}$.`,
        ],
        parts: [
          {
            ask: 'What is the probability that a sign decision is wrong?',
            answer: numeric(p, '', 4),
            hint: r`An error occurs when the noise exceeds $A$ in the opposite direction.`,
            solution: [
              {
                say: 'Evaluate the Gaussian tail probability:',
                tex: r`p=Q(A/\sigma)=Q(${n(amplitude)})=${n(p, 4)}`,
              },
            ],
          },
          {
            ask: 'What is the capacity after the hard sign decision?',
            answer: numeric(hard, 'bits/use'),
            hint: 'From transmitted bit to detected sign, the channel is a BSC.',
            solution: [
              {
                say: 'Compute the BSC capacity:',
                tex: r`C=1-F(${n(p, 4)})=${n(hard, 4)}`,
              },
            ],
          },
          {
            ask: 'What is the unrestricted capacity of the underlying real AWGN channel at the same power?',
            answer: numeric(full, 'bits/use'),
            hint: r`Use the real AWGN capacity formula with factor $\frac12$.`,
            solution: [
              {
                say: r`With $\SNR=${n(amplitude)}^2=${n(snr)}$:`,
                tex: r`C=\tfrac12\log_2(1+${n(snr)})=${n(full, 4)}`,
              },
            ],
          },
          {
            ask: 'What two effects explain the gap between those two capacities?',
            answer: {
              kind: 'choice',
              options: [
                {
                  text: 'Binary input constraint and hard-decision quantization at the receiver.',
                  right: true,
                  reply:
                    'Soft-input BPSK would sit between the two numbers, recovering the quantization loss but still below Gaussian input capacity.',
                },
                {
                  text: 'Non-Gaussian noise and finite block length.',
                  reply:
                    'The noise is Gaussian by definition, and capacity already allows arbitrarily long codes.',
                },
              ],
            },
            hint: 'Consider what is restricted at the transmitter and what is discarded at the receiver.',
            solution: [
              {
                say: r`Gaussian capacity requires a Gaussian input, and by data processing $I(X;\text{sign}(Y))\le I(X;Y)$.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'sensor-energy',
    title: 'Minimum energy for a sensor burst',
    summary: 'Converting the −1.59 dB Shannon limit into joules.',
    lesson: '/gaussian',
    part: 1,
    build: (choose) => {
      const kbit = choose([10, 1, 100, 50])
      const loss = choose([130, 140, 120])
      const n0 = 4e-21
      const perBit = n0 * Math.LN2 * fromDb(loss)
      const total = perBit * kbit * 1000
      const eta = choose([2, 1, 4])
      const penalty = toDb(minEbN0(eta) / Math.LN2)
      return {
        statement: [
          r`A buried sensor must transmit ${String(kbit)} kbit over a link with ${String(loss)} dB path loss and receiver noise density $N_0=4\cdot10^{-21}$ W/Hz.`,
        ],
        parts: [
          {
            ask: 'What is the minimum transmit energy per bit?',
            answer: numeric(perBit * 1e9, 'nJ', perBit * 1e9 < 0.1 ? 4 : 2),
            hint: r`At the receiver, $E_b\ge N_0\ln 2$; scale up by the path loss.`,
            solution: [
              {
                say: 'Scale the minimum received energy back to the transmitter:',
                tex: r`E_b=N_0\ln2\cdot10^{${String(loss / 10)}}=4\cdot10^{-21}\ln2\cdot10^{${String(loss / 10)}}=${n(perBit * 1e9, 4)}\ \text{nJ}`,
              },
            ],
          },
          {
            ask: 'What is the minimum total energy for the entire burst?',
            answer: numeric(total * 1e6, 'µJ', total * 1e6 < 1 ? 4 : 1),
            hint: 'Multiply energy per bit by total bits (watch nJ vs. µJ).',
            solution: [
              {
                say: 'Multiply by the burst size:',
                tex: r`${String(kbit)}\cdot10^3\cdot${n(perBit * 1e9, 4)}\ \text{nJ}=${n(total * 1e6, 4)}\ \mu\text{J}`,
              },
            ],
          },
          {
            ask: r`That limit assumes infinite bandwidth. How many extra dB are needed at spectral efficiency $\eta=${String(eta)}$ b/s/Hz?`,
            answer: numeric(penalty, 'dB', 2),
            hint: r`Take the dB ratio of $\frac{2^\eta-1}{\eta}$ to $\ln 2$.`,
            solution: [
              {
                say: r`Compare the required $E_b/N_0$ at $\eta$ against $\ln 2$:`,
                tex: r`10\log_{10}\frac{(2^{${String(eta)}}-1)/${String(eta)}}{\ln2}=${n(penalty, 2)}\ \text{dB}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'three-bands',
    title: 'Water-filling over three subbands',
    summary: 'Finding the water level, powers, rate, and activation threshold.',
    lesson: '/parallel',
    part: 1,
    build: (choose) => {
      const floors = choose([
        [1, 2, 5],
        [1, 3, 4],
        [0.5, 1, 4],
        [2, 3, 8],
      ])
      const [f1 = 1, f2 = 2, f3 = 5] = floors
      const open3 = 2 * f3 - f1 - f2
      const power = choose([3, 4, 2.5])
      const gains = floors.map((f) => 1 / f)
      const w = waterfill(gains, power)
      const uniform = uniformRate(gains, power)
      const list = floors.slice(0, w.active).map((f) => n(f))
      return {
        statement: [
          r`Three independent complex channels have noise-to-gain ratios $1/g_i=${floors.map((f) => n(f)).join(r`,\;`)}$. The transmitter has total power $P=${n(power)}$ and knows all three gains.`,
        ],
        parts: [
          {
            ask: r`What is the water level $\nu$?`,
            answer: numeric(w.level, ''),
            hint: r`Start assuming all three channels are active; drop the highest floor if $\nu$ falls below it.`,
            solution: [
              {
                say: r`Trying all three gives $\nu=\frac{${n(power)}+${n(f1 + f2 + f3)}}{3}=${n((power + f1 + f2 + f3) / 3)}$, compared against the highest floor ${n(f3)}.${w.active < 3 ? ' Since $\\nu$ is at or below that floor, channel 3 gets zero power and is dropped.' : ''}`,
              },
              {
                say: r`With ${String(w.active)} active channels:`,
                tex: r`\nu=\frac{${n(power)}+${list.join('+')}}{${String(w.active)}}=${n(w.level)}`,
              },
            ],
          },
          {
            ask: 'How much power is allocated to the strongest channel?',
            answer: numeric(w.powers[0] ?? 0, ''),
            hint: r`Compute $P_1 = \nu - 1/g_1$.`,
            solution: [
              {
                say: 'Subtract each floor from the water level (clipping at zero):',
                tex: r`P_1,P_2,P_3=${w.powers.map((x) => n(x)).join(r`,\;`)}`,
              },
            ],
          },
          {
            ask: 'What is the total capacity?',
            answer: numeric(w.total, 'bits/use'),
            hint: r`On each active channel, $1+g_iP_i=g_i\nu=\nu/(1/g_i)$.`,
            solution: [
              {
                say: 'Sum the rates of the active channels:',
                tex: r`C=${floors
                  .slice(0, w.active)
                  .map((f) => r`\log_2\tfrac{${n(w.level)}}{${n(f)}}`)
                  .join('+')}=${n(w.total)}`,
              },
              {
                say: r`For comparison, equal power across all three yields ${n(uniform)} bits/use.`,
              },
            ],
          },
          {
            ask: 'Above what total power $P$ does the third channel become active?',
            answer: numeric(open3, ''),
            hint: 'Set the water level equal to the third floor.',
            solution: [
              {
                say: r`When $\nu=${n(f3)}$, the first two channels hold:`,
                tex: r`P=(${n(f3)}-${n(f1)})+(${n(f3)}-${n(f2)})=${n(open3)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'coupled-antennas',
    title: 'Coupled 2×2 MIMO channel',
    summary: 'Singular values, water-filling, and CSIT vs. no-CSIT capacity.',
    lesson: '/parallel',
    part: 1,
    build: (choose) => {
      const c = choose([0.5, 0.25, 0.6, 0.4])
      const power = choose([4, 6, 10])
      const { s } = svd2([
        [1, c],
        [c, 1],
      ])
      const gains = [s[0] ** 2, s[1] ** 2]
      const w = waterfill(gains, power)
      const threshold = 1 / s[1] ** 2 - 1 / s[0] ** 2
      const blind = uniformRate(gains, power)
      return {
        statement: [
          r`A $2\times 2$ MIMO link has channel matrix`,
          r`$\mathbf H=\begin{bmatrix}1&${n(c)}\\${n(c)}&1\end{bmatrix}$, noise $N_0=1$, and total transmit power $P=${n(power)}$. Both ends know $\mathbf H$.`,
        ],
        parts: [
          {
            ask: r`What is the largest singular value $\sigma_1$?`,
            answer: numeric(s[0], ''),
            hint: r`Test the symmetric eigenvectors $\frac{1}{\sqrt2}(1,1)$ and $\frac1{\sqrt2}(1,-1)$.`,
            solution: [
              {
                say: 'Because $\\mathbf H$ is symmetric, those orthogonal directions scale by $1\\pm c$:',
                tex: r`\sigma_1=1+${n(c)}=${n(s[0])},\qquad\sigma_2=1-${n(c)}=${n(s[1])}`,
              },
              {
                say: 'Check the squared Frobenius norm:',
                tex: r`\sigma_1^2+\sigma_2^2=${n(s[0] ** 2 + s[1] ** 2, 4)}=2(1+${n(c * c, 4)})`,
              },
            ],
          },
          {
            ask: 'Above what total power $P$ does the second stream become active?',
            answer: numeric(threshold, ''),
            hint: r`Water-filling activates stream 2 once $\nu > 1/\sigma_2^2$.`,
            solution: [
              {
                say: r`The two floors are $1/\sigma_1^2=${n(1 / s[0] ** 2)}$ and $1/\sigma_2^2=${n(1 / s[1] ** 2)}$, so stream 2 opens above:`,
                tex: r`P>\frac1{\sigma_2^2}-\frac1{\sigma_1^2}=${n(threshold)}`,
              },
            ],
          },
          {
            ask: r`What is the MIMO capacity at $P=${n(power)}$?`,
            answer: numeric(w.total, 'bits/use'),
            hint:
              w.active === 2
                ? 'Both streams receive power.'
                : 'Only the stronger stream receives power.',
            solution: [
              w.active === 2
                ? {
                    say: r`The water level is $\nu=\frac12(${n(power)}+${n(1 / s[0] ** 2)}+${n(1 / s[1] ** 2)})=${n(w.level)}$, giving powers ${n(w.powers[0] ?? 0)} and ${n(w.powers[1] ?? 0)}:`,
                    tex: r`C=\log_2(\sigma_1^2\nu)+\log_2(\sigma_2^2\nu)=${n(w.rates[0] ?? 0)}+${n(w.rates[1] ?? 0)}=${n(w.total)}`,
                  }
                : {
                    say: 'All power goes to the first singular mode:',
                    tex: r`C=\log_2(1+${n(gains[0] ?? 0)}\cdot${n(power)})=${n(w.total)}`,
                  },
            ],
          },
          {
            ask: r`At the same power $P$, what rate is achieved if only the receiver knows $\mathbf H$?`,
            answer: numeric(blind, 'bits/use'),
            hint: 'Without CSIT, transmit equal power $P/2$ on each antenna.',
            solution: [
              {
                say: r`Each singular mode receives power $P/2=${n(power / 2)}$:`,
                tex: r`\log_2(1+${n(gains[0] ?? 0, 4)}\cdot${n(power / 2)})+\log_2(1+${n(gains[1] ?? 0, 4)}\cdot${n(power / 2)})=${n(blind)}`,
              },
            ],
          },
        ],
      }
    },
  },
]
