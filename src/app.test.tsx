import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRoutes } from './App.tsx'
import { chooser, isCorrect, parseAnswer } from './content/problem-types.ts'
import { PROBLEMS } from './content/problems.ts'
import { UNITS } from './content/units.ts'
import { SECTIONS } from './pages/formula-sheet.ts'

const render = (path: string) =>
  renderToString(
    <StaticRouter location={path}>
      <AppRoutes />
    </StaticRouter>,
  )

/** Text a reader sees, without KaTeX's MathML copy of each formula. */
const visible = (html: string) =>
  html
    .replace(/<annotation[^>]*>.*?<\/annotation>/gs, '')
    .replace(/<!-- -->/g, '')
    .replace(/<[^>]+>/g, ' ')

const BROKEN = [
  /\$/,
  /\bNaN\b/,
  /\bInfinity\b/,
  /\bundefined\b/,
  /\*\*/,
  /[–—“”‘’·]/,
]

const PATHS = [
  '/',
  '/problems',
  '/formulas',
  '/nothing-here',
  ...UNITS.map((u) => u.path),
  ...PROBLEMS.map((p) => `/problems/${p.id}`),
]

describe('every page', () => {
  it.each(PATHS)('%s renders with clean text', (path) => {
    const html = render(path)
    expect(html).not.toContain('katex-error')
    const text = visible(html)
    for (const pattern of BROKEN) {
      const at = text.search(pattern)
      expect(at === -1 ? '' : text.slice(Math.max(0, at - 60), at + 60)).toBe(
        '',
      )
    }
  })

  it('shows the same lesson with a slash at the end', () => {
    expect(visible(render('/gaussian/'))).toBe(visible(render('/gaussian')))
  })

  it('links only to pages that exist', () => {
    const known = new Set(PATHS)
    for (const path of PATHS) {
      for (const [, href = ''] of render(path).matchAll(/href="(\/[^"#?]*)/g)) {
        if (href !== '/third-party-licences.md') {
          expect(known, `${path} links to ${href}`).toContain(href)
        }
      }
    }
  })
})

describe('problems', () => {
  it('cover every lesson', () => {
    const covered = new Set(PROBLEMS.map((p) => p.lesson))
    expect(UNITS.filter((u) => !covered.has(u.path))).toEqual([])
  })

  it.each(PROBLEMS.map((p) => [p.id, p] as const))(
    '%s stays sound for any numbers',
    (_id, problem) => {
      for (let set = 0; set < 200; set += 1) {
        const { statement, parts } = problem.build(chooser(set))
        const words = [
          ...statement,
          ...parts.flatMap((p) => [
            p.ask,
            p.hint,
            ...p.solution.flatMap((s) => [s.say, s.tex ?? '']),
          ]),
        ]
        for (const text of words) {
          expect(text).not.toMatch(/NaN|Infinity|undefined|e-\d/)
          expect((text.match(/\$/g) ?? []).length % 2).toBe(0)
        }
        for (const { answer } of parts) {
          if (answer.kind === 'number') {
            expect(Number.isFinite(answer.value)).toBe(true)
            // What the solution shows must be accepted as an answer.
            expect(
              isCorrect(Number(answer.value.toFixed(answer.digits)), answer),
            ).toBe(true)
            // Zero must not pass because of rounding.
            if (Math.abs(answer.value) > 1e-9) {
              expect(isCorrect(0, answer)).toBe(false)
            }
          } else {
            expect(answer.options.filter((o) => o.right === true)).toHaveLength(
              1,
            )
          }
        }
      }
    },
  )
})

describe('answers', () => {
  it('asks for the exact number when the answer is a count', () => {
    const calls = { value: 790, digits: 0, whole: true }
    expect(isCorrect(790, calls)).toBe(true)
    expect(isCorrect(791, calls)).toBe(false)
  })

  it.each([
    ['0.5', 0.5],
    ['0,5', 0.5],
    ['3/4', 0.75],
    ['12%', 0.12],
    ['−1.59', -1.59],
    ['2e-3', 0.002],
    ['.25', 0.25],
  ])('reads %s', (raw, value) => {
    expect(parseAnswer(raw)).toBeCloseTo(value, 12)
  })

  it.each(['', 'abc', '1/0', '1/2/3', '1.2.3', '%'])('rejects "%s"', (raw) => {
    expect(parseAnswer(raw)).toBeNull()
  })
})

describe('formula sheet', () => {
  it('has formulas for every lesson', () => {
    expect(UNITS.filter((u) => !SECTIONS[u.path]?.length)).toEqual([])
  })
})
