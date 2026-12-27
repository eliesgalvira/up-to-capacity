import { binomial, F, log2, sum } from './math.ts'

export function kraftSum(lengths: ReadonlyArray<number>): number {
  return sum(lengths.map((l) => 2 ** -l))
}

export function averageLength(
  p: ReadonlyArray<number>,
  lengths: ReadonlyArray<number>,
): number {
  return sum(p.map((pi, i) => pi * (lengths[i] ?? 0)))
}

export interface HuffmanStep {
  readonly merged: readonly [string, string]
  readonly weight: number
}

export interface HuffmanCode {
  readonly codes: Array<string>
  readonly lengths: Array<number>
  readonly average: number
  readonly steps: Array<HuffmanStep>
}

/** Binary Huffman code. Ties go to the node created first. */
export function huffman(
  p: ReadonlyArray<number>,
  names: ReadonlyArray<string> = p.map((_, i) => String(i)),
): HuffmanCode {
  interface Node {
    readonly weight: number
    readonly members: Array<number>
    readonly name: string
  }
  const codes = p.map(() => '')
  const steps: Array<HuffmanStep> = []
  let nodes: Array<Node> = p.map((weight, i) => ({
    weight,
    members: [i],
    name: names[i] ?? String(i),
  }))
  while (nodes.length > 1) {
    const order = nodes
      .map((node, index) => ({ node, index }))
      .sort((a, b) => a.node.weight - b.node.weight || a.index - b.index)
    const low = order[0]?.node
    const next = order[1]?.node
    if (low === undefined || next === undefined) {
      break
    }
    for (const i of next.members) {
      codes[i] = '0' + (codes[i] ?? '')
    }
    for (const i of low.members) {
      codes[i] = '1' + (codes[i] ?? '')
    }
    const weight = low.weight + next.weight
    steps.push({ merged: [next.name, low.name], weight })
    nodes = nodes.filter((n) => n !== low && n !== next)
    nodes.push({
      weight,
      members: [...next.members, ...low.members],
      name: next.name + low.name,
    })
  }
  const lengths = codes.map((c) => c.length)
  return { codes, lengths, average: averageLength(p, lengths), steps }
}

/** Probabilities of all blocks of n binary symbols with Pr(1) = p. */
export function blockPmf(p: number, n: number): Array<number> {
  return Array.from({ length: 2 ** n }, (_, word) => {
    let prob = 1
    for (let i = 0; i < n; i += 1) {
      prob *= (word >> i) & 1 ? p : 1 - p
    }
    return prob
  })
}

/** Huffman bits per source symbol when coding blocks of n. */
export function blockRate(p: number, n: number): number {
  return huffman(blockPmf(p, n)).average / n
}

export interface TypicalSet {
  /** Per count of ones: probability, information per symbol, membership. */
  readonly classes: Array<{
    readonly ones: number
    readonly prob: number
    readonly info: number
    readonly typical: boolean
  }>
  readonly probability: number
  /** log2 of the number of typical sequences divided by n. */
  readonly rate: number
}

export function typicalSet(p: number, n: number, delta: number): TypicalSet {
  const h = F(p)
  const classes = Array.from({ length: n + 1 }, (_, ones) => {
    const info = -(ones * log2(p) + (n - ones) * log2(1 - p)) / n
    return {
      ones,
      prob: binomial(n, ones, p),
      info,
      typical: Math.abs(info - h) <= delta + 1e-12,
    }
  })
  const typical = classes.filter((c) => c.typical)
  // Each sequence in a class has probability 2^(-n info): count = prob / that.
  const logs = typical.map((c) => log2(c.prob) + n * c.info)
  const top = Math.max(...logs)
  const rate =
    logs.length === 0
      ? 0
      : (top + log2(sum(logs.map((l) => 2 ** (l - top))))) / n
  return { classes, probability: sum(typical.map((c) => c.prob)), rate }
}
