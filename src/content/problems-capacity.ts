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
    summary: 'Joint entropy and what one variable says about another.',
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
          r`In a town it rains on a share ${n(rain)} of the days. Your neighbour takes an umbrella with probability ${n(wet)} when it rains and ${n(dry)} when it does not. Let $X$ say whether it rains and $Y$ whether the neighbour takes the umbrella.`,
        ],
        parts: [
          {
            ask: r`What is $H(X)$?`,
            answer: numeric(e.hx, 'bits'),
            hint: r`$X$ is binary, so use $F(p)$.`,
            solution: [
              {
                say: 'The binary entropy function gives it directly.',
                tex: r`H(X)=F(${n(rain)})=${n(e.hx)}\ \text{bits}`,
              },
            ],
          },
          {
            ask: r`What is $H(Y|X)$, the doubt about the umbrella when you know the weather?`,
            answer: numeric(randomness, 'bits'),
            hint: r`It is the average of two binary entropies, weighted by the weather.`,
            solution: [
              {
                say: 'Average the entropy of each row.',
                tex: r`H(Y|X)=${n(rain)}\,F(${n(wet)})+${n(1 - rain)}\,F(${n(dry)})=${n(randomness)}`,
              },
            ],
          },
          {
            ask: r`How many bits about the weather do you get from seeing the neighbour?`,
            answer: numeric(e.mi, 'bits'),
            hint: r`$I(X;Y)=H(Y)-H(Y|X)$. First find $\Pr(Y=1)$.`,
            solution: [
              {
                say: 'The umbrella appears with probability',
                tex: r`\Pr(Y=1)=${n(rain)}\cdot${n(wet)}+${n(1 - rain)}\cdot${n(dry)}=${n(py)}`,
              },
              {
                say: 'Subtract the randomness from the entropy of the output.',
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
    title: 'A code built for another source',
    summary: 'What a mismatched code costs, measured as a divergence.',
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
          r`A sensor reports one of four states with probabilities $\frac12,\frac14,\frac18,\frac18$. By mistake it was shipped with the code of another model, whose codewords for those states have lengths ${lengths.join(', ')}.`,
        ],
        parts: [
          {
            ask: 'How many bits per report does the sensor send?',
            answer: numeric(used, 'bits per report'),
            hint: 'Average the lengths with the true probabilities.',
            solution: [
              {
                say: 'The average length is',
                tex: r`\bar L=\tfrac12\cdot${lengths[0] ?? 0}+\tfrac14\cdot${lengths[1] ?? 0}+\tfrac18\cdot${lengths[2] ?? 0}+\tfrac18\cdot${lengths[3] ?? 0}=${n(used)}`,
              },
            ],
          },
          {
            ask: 'How many would the best code send?',
            answer: numeric(h, 'bits per report'),
            hint: r`All probabilities are powers of $\frac12$.`,
            solution: [
              {
                say: r`With lengths $\log_2(1/p_i)=1,2,3,3$ the code meets the entropy exactly.`,
                tex: r`H=\tfrac12\cdot1+\tfrac14\cdot2+2\cdot\tfrac18\cdot3=${n(h)}`,
              },
            ],
          },
          {
            ask: r`The shipped code is ideal for a source $q$. What is $D(p\,\|\,q)$?`,
            answer: numeric(d, 'bits'),
            hint: r`The code is complete, so $q_i=2^{-\ell_i}$. You can also get it by subtracting two numbers you already have.`,
            solution: [
              {
                say: r`Since $\ell_i=\log_2(1/q_i)$, the average length is $H(p)+D(p\,\|\,q)$.`,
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
    title: 'Is it worth coding pairs?',
    summary: 'Huffman on blocks of two, and the point where it stops helping.',
    lesson: '/compression',
    part: 1,
    build: (choose) => {
      const p = choose([0.2, 0.1, 0.15, 0.25, 0.3])
      const q = 1 - p
      const rate = blockRate(p, 2)
      return {
        statement: [
          r`A memoryless binary source emits a one with probability $p=${n(p)}$. You group its output in pairs and give each pair a Huffman codeword.`,
        ],
        parts: [
          {
            ask: 'How many bits per source symbol does the pair code use?',
            answer: numeric(rate, 'bits per symbol'),
            hint: r`The pairs have probabilities $q^2,\;pq,\;pq,\;p^2$ with $q=1-p$. Divide the average length by 2.`,
            solution: [
              {
                say: 'Merging the two rarest pairs twice gives lengths 1, 2, 3, 3.',
                tex: r`\bar L=1\cdot${n(q * q, 4)}+2\cdot${n(p * q, 4)}+3\cdot(${n(p * q, 4)}+${n(p * p, 4)})=${n(2 * rate, 4)}`,
              },
              {
                say: 'Per source symbol that is half.',
                tex: r`\bar L/2=${n(rate, 4)}`,
              },
            ],
          },
          {
            ask: 'What is the lowest rate that any lossless code can reach?',
            answer: numeric(F(p), 'bits per symbol'),
            hint: 'The source coding theorem.',
            solution: [
              {
                say: 'The entropy of the source.',
                tex: r`F(${n(p)})=${n(F(p), 4)}`,
              },
            ],
          },
          {
            ask: r`Coding pairs only helps while $p$ is small enough. At which $p$ below $\frac12$ does the best pair code reach 1 bit per symbol?`,
            answer: numeric((3 - Math.sqrt(5)) / 2, '', 3),
            hint: r`After the first merge the nodes weigh $q^2$, $pq$ and $p$. The short codeword for $q^2$ survives only if $q^2$ is still the heaviest.`,
            solution: [
              {
                say: r`The merged node of $pq$ and $p^2$ weighs $p$. If $q^2>p$, the most likely pair keeps a 1-bit codeword. If $q^2<p$, the next merge joins $q^2$ with $pq$ and all four codewords have 2 bits.`,
              },
              {
                say: 'The limit is where both weigh the same.',
                tex: r`(1-p)^2=p\;\Rightarrow\;p=\frac{3-\sqrt5}{2}=0.382`,
              },
              {
                say: r`At that point the first formula also gives $\bar L=2$, so the rate has no jump.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'typical-count',
    title: 'How many files are typical?',
    summary: 'Counting sequences with the asymptotic equipartition property.',
    lesson: '/compression',
    part: 1,
    build: (choose) => {
      const p = choose([0.1, 0.2, 0.05, 0.11])
      const length = choose([1000, 2000, 5000])
      const h = F(p)
      return {
        statement: [
          r`A fax page is modelled as ${String(length)} independent pixels. Each is black with probability ${n(p)}.`,
        ],
        parts: [
          {
            ask: r`The number of typical pages is about $2^m$. What is $m$?`,
            answer: numeric(length * h, '', 0),
            hint: r`There are about $2^{NH}$ typical sequences.`,
            solution: [
              {
                say: 'Multiply the length by the entropy.',
                tex: r`m=NH=${String(length)}\cdot${n(h, 4)}=${n(length * h, 0)}`,
              },
            ],
          },
          {
            ask: r`Typical pages are a share $2^{-s}$ of all possible pages. What is $s$?`,
            answer: numeric(length * (1 - h), '', 0),
            hint: r`There are $2^{N}$ pages in total.`,
            solution: [
              {
                say: 'Divide the two counts.',
                tex: r`\frac{2^{NH}}{2^{N}}=2^{-N(1-H)}\;\Rightarrow\;s=${String(length)}\cdot(1-${n(h, 4)})=${n(length * (1 - h), 0)}`,
              },
            ],
          },
          {
            ask: 'Which single page is the most likely one?',
            answer: {
              kind: 'choice',
              options: [
                {
                  text: 'The blank page, and it is not typical.',
                  right: true,
                  reply: r`White is the likelier value for every pixel, so all white has the highest probability of any single page. A typical page has about ${n(length * p, 0)} black pixels, and there are so many of them that together they take nearly all the probability.`,
                },
                {
                  text: r`Any page with ${n(length * p, 0)} black pixels.`,
                  reply:
                    'Those pages are typical, but each one is less likely than the blank page, because every black pixel replaces a likelier white one.',
                },
                {
                  text: 'All pages are equally likely.',
                  reply:
                    'That holds only approximately, and only among the typical ones.',
                },
              ],
            },
            hint: 'Compare the probability of one white pixel with that of one black pixel.',
            solution: [
              {
                say: r`The blank page has probability $${n(1 - p)}^{${String(length)}}$. Swapping any pixel to black multiplies it by $${n(p)}/${n(1 - p)}$, which is below 1.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'fragile-ones',
    title: 'A line where only the ones get lost',
    summary:
      'The Z-channel with equal use, with the best use, and in the limit.',
    lesson: '/channels',
    part: 1,
    build: (choose) => {
      const p = choose([0.5, 0.25, 0.2, 0.4])
      const even = mutualInformation(zChannel(p), [0.5, 0.5])
      const c = zCapacity(p)
      return {
        statement: [
          r`An optical link sends a pulse for a one and darkness for a zero. Darkness always arrives as darkness. A pulse is missed with probability $p=${n(p)}$ and is then read as a zero.`,
        ],
        parts: [
          {
            ask: 'How many bits per use get across if zeros and ones are equally likely?',
            answer: numeric(even, 'bits per use'),
            hint: r`$I=H(Y)-H(Y|X)$. Only the input 1 leaves doubt about the output.`,
            solution: [
              {
                say: r`A pulse is seen with probability $\frac12(1-p)=${n(0.5 * (1 - p), 4)}$.`,
                tex: r`I=F(${n(0.5 * (1 - p), 4)})-\tfrac12F(${n(p)})=${n(even, 4)}`,
              },
            ],
          },
          {
            ask: 'What is the capacity?',
            answer: numeric(c.capacity, 'bits per use'),
            hint: r`Write $I$ as a function of $s$, the chance that a pulse is seen, and differentiate.`,
            solution: [
              {
                say: r`With $s=q(1-p)$ and $k=F(p)/(1-p)=${n(F(p) / (1 - p), 4)}$ the information is $F(s)-ks$. Its slope is zero when $\log_2\frac{1-s}{s}=k$.`,
                tex: r`C=\log_2(1+2^{-k})=${n(c.capacity, 4)}`,
              },
            ],
          },
          {
            ask: 'What share of the symbols should be pulses to reach it?',
            answer: numeric(c.noisyShare, '', 3),
            hint: r`$q=s/(1-p)$ with the $s$ from the last part.`,
            solution: [
              {
                say: 'Solve for the input share.',
                tex: r`s=\frac{1}{1+2^{k}}=${n(c.noisyShare * (1 - p), 4)},\qquad q=\frac{s}{1-p}=${n(c.noisyShare, 4)}`,
              },
            ],
          },
          {
            ask: r`As the link gets worse, $p\to1$, what does the best share of pulses tend to?`,
            answer: {
              kind: 'choice',
              options: [
                {
                  text: r`$1/e\approx0.37$`,
                  right: true,
                  reply: r`Near $p=1$, $k\approx\log_2 e+\log_2\frac1{1-p}$, so $2^{k}\approx\frac{e}{1-p}$ and $q\to\frac1e$.`,
                },
                {
                  text: '0, since pulses almost never arrive',
                  reply:
                    'With no pulses the output is always zero and nothing is learned. The rare pulse that does arrive carries many bits.',
                },
                {
                  text: r`$\frac12$, as in a symmetric channel`,
                  reply: 'The channel gets less symmetric as p grows.',
                },
              ],
            },
            hint: r`Expand $F(p)/(1-p)$ for $p$ close to 1.`,
            solution: [
              {
                say: r`Let $\epsilon=1-p$. Then $F(p)\approx\epsilon\log_2\frac{e}{\epsilon}$, so $k\approx\log_2\frac e\epsilon$.`,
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
    title: 'Four phases that slip to a neighbour',
    summary: 'A symmetric channel, and the temptation to use half the symbols.',
    lesson: '/channels',
    part: 1,
    build: (choose) => {
      const p = choose([0.1, 0.2, 0.05, 0.15])
      const four = 2 - F(p) - p
      return {
        statement: [
          r`A QPSK link shows four phases, 0 to 3. Each symbol arrives intact with probability ${n(1 - p)}. Otherwise it slips to one of its two neighbours on the circle, each with probability ${n(p / 2, 4)}.`,
        ],
        parts: [
          {
            ask: 'What is the capacity with all four phases?',
            answer: numeric(four, 'bits per use'),
            hint: r`The channel is symmetric: $C=\log_24-H(\text{one row})$. Use the grouping property for the row.`,
            solution: [
              {
                say: 'Group the two slips: first whether it slipped, then to which side.',
                tex: r`H(${n(1 - p)},${n(p / 2, 4)},${n(p / 2, 4)})=F(${n(p)})+${n(p)}\cdot1=${n(F(p) + p, 4)}`,
              },
              {
                say: 'Subtract from 2 bits.',
                tex: r`C=2-${n(F(p) + p, 4)}=${n(four, 4)}`,
              },
            ],
          },
          {
            ask: 'A colleague uses only the opposite phases 0 and 2. What is the capacity now?',
            answer: numeric(1 - p, 'bits per use'),
            hint: r`Phases 1 and 3 can come from either symbol with the same probability. What does the receiver learn from them?`,
            solution: [
              {
                say: r`Receiving 1 or 3 says nothing about which symbol was sent, so together they act as an erasure, which happens with probability $p$.`,
                tex: r`C=1-p=${n(1 - p)}`,
              },
            ],
          },
          {
            ask: r`For which slip probability do both designs carry the same?`,
            answer: numeric(0.5, '', 2),
            hint: 'Subtract the two capacities.',
            solution: [
              {
                say: 'The difference is the capacity of a BSC, which is never negative.',
                tex: r`\big(2-F(p)-p\big)-(1-p)=1-F(p)=0\iff p=\tfrac12`,
              },
              { say: 'Everywhere else, four phases carry more.' },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'spare-symbol',
    title: 'One symbol the noise cannot touch',
    summary: 'Add a clean symbol to a noisy binary channel.',
    lesson: '/channels',
    part: 1,
    build: (choose) => {
      const p = choose([0.11, 0.2, 0.05, 0.3])
      const c1 = bscCapacity(p)
      const c = Math.log2(2 ** c1 + 1)
      return {
        statement: [
          r`A transmitter can send +1 or −1, which the receiver confuses with probability $p=${n(p)}$, or stay silent. The receiver always recognises silence.`,
        ],
        parts: [
          {
            ask: r`What is the capacity if silence is never used?`,
            answer: numeric(c1, 'bits per use'),
            hint: 'It is a binary symmetric channel.',
            solution: [
              { say: 'Directly:', tex: r`C_1=1-F(${n(p)})=${n(c1, 4)}` },
            ],
          },
          {
            ask: 'And with silence as a third symbol?',
            answer: numeric(c, 'bits per use'),
            hint: r`Choosing between "speak" and "stay silent" is itself information. Maximise $F(a)+a\,C_1$.`,
            solution: [
              {
                say: r`Speak a share $a$ of the time: $I=F(a)+a\,C_1$. The maximum follows from $\log_2\frac{1-a}{a}+C_1=0$.`,
                tex: r`C=\log_2\!\big(2^{C_1}+2^{0}\big)=\log_2(${n(2 ** c1, 4)}+1)=${n(c, 4)}`,
              },
            ],
          },
          {
            ask: 'What share of the time should the transmitter stay silent?',
            answer: numeric(1 / (2 ** c1 + 1), '', 3),
            hint: r`$1-a$ from the last part.`,
            solution: [
              {
                say: 'The clean symbol gets the share',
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
    title: 'A chain of repeaters',
    summary: 'Forward raw bits or decode at each hop.',
    lesson: '/channels',
    part: 1,
    build: (choose) => {
      const p = choose([0.05, 0.02, 0.1, 0.03])
      const hops = choose([3, 4, 5])
      const flip = cascadeFlip(p, hops)
      return {
        statement: [
          r`A bit crosses ${String(hops)} radio hops. Each one flips it with probability ${n(p)}, independently.`,
        ],
        parts: [
          {
            ask: 'If each relay just repeats the bit it received, what is the flip probability from end to end?',
            answer: numeric(flip, '', 4),
            hint: r`Track $1-2p$: it multiplies from hop to hop.`,
            solution: [
              {
                say: 'An even number of flips cancels, so',
                tex: r`p_{\text{end}}=\tfrac12\big(1-(1-2p)^{${String(hops)}}\big)=\tfrac12\big(1-${n(1 - 2 * p)}^{${String(hops)}}\big)=${n(flip, 4)}`,
              },
            ],
          },
          {
            ask: 'What is the capacity of that chain?',
            answer: numeric(bscCapacity(flip), 'bits per use'),
            hint: 'A chain of BSCs is a BSC.',
            solution: [
              {
                say: 'With the end-to-end flip probability,',
                tex: r`C=1-F(${n(flip, 4)})=${n(bscCapacity(flip), 4)}`,
              },
            ],
          },
          {
            ask: 'And if every relay decodes long codewords and encodes them again?',
            answer: numeric(bscCapacity(p), 'bits per use'),
            hint: 'Each hop starts clean.',
            solution: [
              {
                say: 'Below the capacity of one hop every relay recovers the message, so the chain carries as much as a single hop.',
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
    title: 'Will the camera fit?',
    summary: 'Use the coding theorem and its converse on a real decision.',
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
          r`A drone radio sends 1000 binary symbols per millisecond over a symmetric channel that flips each with probability $p=${n(p)}$. The camera produces ${String(rate)} kbit/s after compression, and compressed bits look like fair coin flips.`,
        ],
        parts: [
          {
            ask: 'What is the capacity of the radio in kbit/s?',
            answer: numeric(1000 * c, 'kbit/s', 0),
            hint: '1000 symbols per millisecond are 1000 thousand symbols per second.',
            solution: [
              {
                say: 'Capacity per use times uses per second:',
                tex: r`C=(1-F(${n(p)}))\cdot1000=${n(1000 * c, 0)}\ \text{kbit/s}`,
              },
            ],
          },
          {
            ask: 'Can a good enough code deliver the stream without errors?',
            answer: {
              kind: 'choice',
              options: [
                {
                  text: 'No, whatever the code',
                  right: true,
                  reply: r`The rate is above capacity. By the converse the error probability stays away from zero for every code and every length.`,
                },
                {
                  text: 'Yes, with a long enough codeword',
                  reply:
                    'Length helps only below capacity. Here it makes packet loss certain.',
                },
                {
                  text: 'Yes, with feedback',
                  reply:
                    'Feedback does not raise the capacity of a memoryless channel.',
                },
              ],
            },
            hint: 'Compare the two rates.',
            solution: [
              {
                say: r`$R=${String(rate)}$ kbit/s and $C=${n(1000 * c, 0)}$ kbit/s, so $R>C$.`,
              },
            ],
          },
          {
            ask: 'If you send it anyway, what is the lowest bit error rate that theory allows?',
            answer: numeric(floor, '', 4),
            hint: r`Solve $R\,(1-F(P_b))=C$ for $P_b$, numerically or with the figure in lesson 4.`,
            solution: [
              {
                say: 'The information that must survive per camera bit is limited by',
                tex: r`1-F(P_b)=\frac{C}{R}=${n(c / share, 4)}\;\Rightarrow\;F(P_b)=${n(1 - c / share, 4)}`,
              },
              {
                say: 'Invert the binary entropy function.',
                tex: r`P_b\approx${n(floor, 4)}`,
              },
            ],
          },
          {
            ask: 'How many symbols per second would the radio need for an error-free stream, at least?',
            answer: numeric(rate / c, 'thousand symbols per second', 0),
            hint: r`Set $R=C$.`,
            solution: [
              {
                say: 'Divide the bit rate by the capacity per symbol.',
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
    title: 'Downlink from a small satellite',
    summary: 'Capacity, the value of more bandwidth and the energy per bit.',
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
          r`A satellite signal arrives with $P/N_0=${n(power)}$ MHz and uses a band of $B=${n(b)}$ MHz. The noise is white and Gaussian.`,
        ],
        parts: [
          {
            ask: 'What is the capacity?',
            answer: numeric(c, 'Mbit/s'),
            hint: r`$C=B\log_2(1+\frac{P}{N_0B})$.`,
            solution: [
              {
                say: r`The SNR is ${n(snr)}.`,
                tex: r`C=${n(b)}\log_2(1+${n(snr)})=${n(c)}\ \text{Mbit/s}`,
              },
            ],
          },
          {
            ask: 'The band is doubled and the power stays. What is the capacity now?',
            answer: numeric(wide, 'Mbit/s'),
            hint: 'The noise power doubles too.',
            solution: [
              {
                say: r`The SNR falls to ${n(snr / 2)}.`,
                tex: r`C=${n(2 * b)}\log_2(1+${n(snr / 2)})=${n(wide)}\ \text{Mbit/s}`,
              },
            ],
          },
          {
            ask: 'What is the most that any amount of bandwidth could give?',
            answer: numeric(limit, 'Mbit/s'),
            hint: r`Let $B\to\infty$ and use $\ln(1+x)\approx x$.`,
            solution: [
              {
                say: 'The wideband limit is',
                tex: r`\frac{P}{N_0\ln2}=\frac{${n(power)}}{0.693}=${n(limit)}\ \text{Mbit/s}`,
              },
            ],
          },
          {
            ask: r`Working exactly at capacity in the original band, what is $E_b/N_0$ in dB?`,
            answer: numeric(toDb(ebn0), 'dB', 2),
            hint: r`$\frac{E_b}{N_0}=\frac{P/N_0}{R}$.`,
            solution: [
              {
                say: 'Energy per bit is power divided by rate.',
                tex: r`\EbN=\frac{${n(power)}}{${n(c)}}=${n(ebn0)}=${n(toDb(ebn0), 2)}\ \text{dB}`,
              },
              {
                say: r`Every working link is above the floor of −1.59 dB.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'sign-only',
    title: 'A receiver that keeps only the sign',
    summary: 'Turn a Gaussian channel into a BSC and count the damage.',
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
          r`A cheap receiver samples a real signal $\pm A$ in Gaussian noise of standard deviation $\sigma=A/${n(amplitude)}$ and stores only the sign of each sample. Use $Q(${n(amplitude)})=${n(p, 4)}$.`,
        ],
        parts: [
          {
            ask: 'With which probability is a stored sign wrong?',
            answer: numeric(p, '', 4),
            hint: r`The noise must exceed $A$ in the wrong direction.`,
            solution: [
              {
                say: 'The tail of the Gaussian beyond the amplitude:',
                tex: r`p=Q(A/\sigma)=Q(${n(amplitude)})=${n(p, 4)}`,
              },
            ],
          },
          {
            ask: 'What is the capacity after the sign is taken?',
            answer: numeric(hard, 'bits per use'),
            hint: 'The channel from the bit to the sign is a BSC.',
            solution: [
              {
                say: 'So',
                tex: r`C=1-F(${n(p, 4)})=${n(hard, 4)}`,
              },
            ],
          },
          {
            ask: 'What is the capacity of the Gaussian channel itself, with any input of the same power?',
            answer: numeric(full, 'bits per use'),
            hint: 'The channel is real.',
            solution: [
              {
                say: r`The SNR is $${n(amplitude)}^2=${n(snr)}$.`,
                tex: r`C=\tfrac12\log_2(1+${n(snr)})=${n(full, 4)}`,
              },
            ],
          },
          {
            ask: 'Two things separate the last two numbers. Which ones?',
            answer: {
              kind: 'choice',
              options: [
                {
                  text: 'The input is limited to two points, and the receiver throws information away.',
                  right: true,
                  reply:
                    'With soft samples the same two-point input would land between the two values.',
                },
                {
                  text: 'The noise is not Gaussian, and the code is too short.',
                  reply:
                    'The noise is Gaussian by assumption, and capacity already allows any code length.',
                },
              ],
            },
            hint: 'Look at the transmitter and at the receiver.',
            solution: [
              {
                say: r`Capacity needs a Gaussian input, and data processing says that $I(X;\text{sign}(Y))\le I(X;Y)$.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'sensor-energy',
    title: 'The least energy for a reading',
    summary: 'Turn −1.59 dB into joules.',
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
          r`A buried sensor must deliver ${String(kbit)} kbit. The path loss to the receiver is ${String(loss)} dB and the receiver noise density is $N_0=4\cdot10^{-21}$ W/Hz.`,
        ],
        parts: [
          {
            ask: 'How much transmit energy does each bit need at the very least?',
            answer: numeric(perBit * 1e9, 'nJ', perBit * 1e9 < 0.1 ? 4 : 2),
            hint: r`At the receiver $E_b\ge N_0\ln2$. The path loss multiplies it.`,
            solution: [
              {
                say: 'Refer the minimum energy back to the transmitter.',
                tex: r`E_b=N_0\ln2\cdot10^{${String(loss / 10)}}=4\cdot10^{-21}\ln2\cdot10^{${String(loss / 10)}}=${n(perBit * 1e9, 4)}\ \text{nJ}`,
              },
            ],
          },
          {
            ask: 'And the whole reading?',
            answer: numeric(total * 1e6, 'µJ', total * 1e6 < 1 ? 4 : 1),
            hint: 'Multiply by the number of bits. Mind the units.',
            solution: [
              {
                say: 'In total',
                tex: r`${String(kbit)}\cdot10^3\cdot${n(perBit * 1e9, 4)}\ \text{nJ}=${n(total * 1e6, 4)}\ \mu\text{J}`,
              },
            ],
          },
          {
            ask: r`That limit needs unlimited bandwidth. How many more decibels does a link at ${String(eta)} b/s/Hz need?`,
            answer: numeric(penalty, 'dB', 2),
            hint: r`Compare $\frac{2^\eta-1}{\eta}$ with $\ln2$.`,
            solution: [
              {
                say: 'The ratio of the two minimum energies is',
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
    title: 'Three bands, one amplifier',
    summary: 'Water-filling by hand, with the level at which each band opens.',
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
          r`Three independent complex channels have noise-to-gain ratios $1/g_i=${floors.map((f) => n(f)).join(r`,\;`)}$. The transmitter has total power $P=${n(power)}$ and knows all three.`,
        ],
        parts: [
          {
            ask: r`What is the water level $\nu$?`,
            answer: numeric(w.level, ''),
            hint: 'Assume all three are in use, compute the level and check it against the highest floor.',
            solution: [
              {
                say: r`With all three, $\nu=\frac{${n(power)}+${n(f1 + f2 + f3)}}{3}=${n((power + f1 + f2 + f3) / 3)}$, against a highest floor of ${n(f3)}.${w.active < 3 ? ' The water does not rise above that floor, so the third channel gets nothing. Drop it.' : ''}`,
              },
              {
                say: r`With ${String(w.active)} in use:`,
                tex: r`\nu=\frac{${n(power)}+${list.join('+')}}{${String(w.active)}}=${n(w.level)}`,
              },
            ],
          },
          {
            ask: 'How much power goes to the best channel?',
            answer: numeric(w.powers[0] ?? 0, ''),
            hint: 'Level minus floor.',
            solution: [
              {
                say: 'The powers are level minus floor, or zero:',
                tex: r`P_1,P_2,P_3=${w.powers.map((x) => n(x)).join(r`,\;`)}`,
              },
            ],
          },
          {
            ask: 'What is the total rate?',
            answer: numeric(w.total, 'bits per use'),
            hint: r`For a channel in use, $1+g_iP_i=g_i\nu$.`,
            solution: [
              {
                say: 'Add the rates of the channels in use.',
                tex: r`C=${floors
                  .slice(0, w.active)
                  .map((f) => r`\log_2\tfrac{${n(w.level)}}{${n(f)}}`)
                  .join('+')}=${n(w.total)}`,
              },
              {
                say: r`Equal power on all three would give ${n(uniform)} bits per use.`,
              },
            ],
          },
          {
            ask: 'Above which total power does the third channel get a share?',
            answer: numeric(open3, ''),
            hint: 'The level must reach its floor.',
            solution: [
              {
                say: r`At $\nu=${n(f3)}$ the first two channels hold`,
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
    title: 'Two antennas that leak into each other',
    summary: 'Singular values, water-filling and when to send two streams.',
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
          r`A link has two transmit and two receive antennas with`,
          r`$\mathbf H=\begin{bmatrix}1&${n(c)}\\${n(c)}&1\end{bmatrix}$, $N_0=1$ and total transmit power $P=${n(power)}$. Both ends know $\mathbf H$.`,
        ],
        parts: [
          {
            ask: 'What is the largest singular value?',
            answer: numeric(s[0], ''),
            hint: r`Try the directions $\frac{1}{\sqrt2}(1,1)$ and $\frac1{\sqrt2}(1,-1)$.`,
            solution: [
              {
                say: 'Those two directions keep their direction through the channel, so',
                tex: r`\sigma_1=1+${n(c)}=${n(s[0])},\qquad\sigma_2=1-${n(c)}=${n(s[1])}`,
              },
              {
                say: 'Check with the total energy of the matrix.',
                tex: r`\sigma_1^2+\sigma_2^2=${n(s[0] ** 2 + s[1] ** 2, 4)}=2(1+${n(c * c, 4)})`,
              },
            ],
          },
          {
            ask: 'Above which power is a second stream worth sending?',
            answer: numeric(threshold, ''),
            hint: 'Water-filling over two channels: the level must pass the higher floor.',
            solution: [
              {
                say: r`The floors are $1/\sigma_1^2=${n(1 / s[0] ** 2)}$ and $1/\sigma_2^2=${n(1 / s[1] ** 2)}$.`,
                tex: r`P>\frac1{\sigma_2^2}-\frac1{\sigma_1^2}=${n(threshold)}`,
              },
            ],
          },
          {
            ask: r`What is the capacity at $P=${n(power)}$?`,
            answer: numeric(w.total, 'bits per use'),
            hint:
              w.active === 2
                ? 'Both streams are active.'
                : 'Only one stream is active.',
            solution: [
              w.active === 2
                ? {
                    say: r`The level is $\nu=\frac12(${n(power)}+${n(1 / s[0] ** 2)}+${n(1 / s[1] ** 2)})=${n(w.level)}$ and the powers are ${n(w.powers[0] ?? 0)} and ${n(w.powers[1] ?? 0)}.`,
                    tex: r`C=\log_2(\sigma_1^2\nu)+\log_2(\sigma_2^2\nu)=${n(w.rates[0] ?? 0)}+${n(w.rates[1] ?? 0)}=${n(w.total)}`,
                  }
                : {
                    say: 'All the power goes to the strong stream.',
                    tex: r`C=\log_2(1+${n(gains[0] ?? 0)}\cdot${n(power)})=${n(w.total)}`,
                  },
            ],
          },
          {
            ask: r`At the same power, what rate is possible if only the receiver knows $\mathbf H$?`,
            answer: numeric(blind, 'bits per use'),
            hint: 'The transmitter has no preferred direction, so each antenna gets half the power.',
            solution: [
              {
                say: r`Both streams get $P/2=${n(power / 2)}$.`,
                tex: r`\log_2(1+${n(gains[0] ?? 0, 4)}\cdot${n(power / 2)})+\log_2(1+${n(gains[1] ?? 0, 4)}\cdot${n(power / 2)})=${n(blind)}`,
              },
            ],
          },
        ],
      }
    },
  },
]
