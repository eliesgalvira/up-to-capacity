import type { AskOption, DerivationStep } from '@/components/blocks.tsx'
import { makeRng } from '@/domain/rng.ts'
import type { Locale } from '@/lib/locale-context.ts'

export interface LocalizedText {
  readonly es: string
  readonly en: string
}

export type Answer =
  | {
      readonly kind: 'number'
      readonly value: number
      readonly unit: string
      /** Decimals shown in the solution. */
      readonly digits: number
      /** A count: only the exact number is right. */
      readonly whole?: boolean
    }
  | { readonly kind: 'choice'; readonly options: ReadonlyArray<AskOption> }

export interface ProblemPart {
  readonly ask: string
  readonly answer: Answer
  readonly hint: string
  readonly solution: ReadonlyArray<DerivationStep>
}

export interface ProblemInstance {
  readonly statement: ReadonlyArray<string>
  readonly parts: ReadonlyArray<ProblemPart>
}

export interface Problem {
  readonly id: string
  readonly title: LocalizedText
  readonly summary: LocalizedText
  /** Path of the lesson it belongs to. */
  readonly lesson: string
  readonly part: 1 | 2 | 3
  readonly build: (choose: Choose, locale?: Locale) => ProblemInstance
}

/** Picks one option per call. Set 0 always takes the first of each list. */
export type Choose = <A>(options: readonly [A, ...Array<A>]) => A

export function chooser(set: number): Choose {
  const rng = makeRng(set * 7841 + 13)
  return (options) => (set === 0 ? options[0] : rng.pick(options))
}

/** Reads 0.5, 0,5, 1/3, 12% and 1e-3. Null when it is not a number. */
export function parseAnswer(raw: string): number | null {
  const text = raw.trim().replace(/\s/g, '').replace('−', '-').replace(',', '.')
  const percent = text.endsWith('%')
  const body = percent ? text.slice(0, -1) : text
  const [top = '', bottom, ...rest] = body.split('/')
  const numeric = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i
  if (
    rest.length > 0 ||
    !numeric.test(top) ||
    (bottom !== undefined && !numeric.test(bottom))
  ) {
    return null
  }
  const value = Number(top) / (bottom === undefined ? 1 : Number(bottom))
  return Number.isFinite(value) ? (percent ? value / 100 : value) : null
}

/**
 * Counts must match exactly. Other answers may be 2% off, or half a unit of
 * the last shown decimal.
 */
export function isCorrect(
  given: number,
  {
    value,
    digits,
    whole = false,
  }: Omit<Extract<Answer, { kind: 'number' }>, 'kind' | 'unit'>,
): boolean {
  if (whole) {
    return given === value
  }
  return (
    Math.abs(given - value) <=
    Math.max(0.02 * Math.abs(value), 0.5 * 10 ** -digits) + 1e-12
  )
}
