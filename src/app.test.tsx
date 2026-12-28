import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRoutes } from './App.tsx'
import { chooser, isCorrect, parseAnswer } from './content/problem-types.ts'
import { PROBLEMS } from './content/problems.ts'
import { UNITS } from './content/units.ts'
import { localizedPath, type Locale } from './lib/locale-context.ts'
import { formulaSectionsFor } from './pages/formula-sheet.ts'

const LOCALES: ReadonlyArray<Locale> = ['es', 'en']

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

const LOCALIZED_PATHS = LOCALES.flatMap((locale) =>
  PATHS.map((path) => [locale, localizedPath(path, locale)] as const),
)

describe('every page', () => {
  it.each(LOCALIZED_PATHS)(
    '[%s] %s renders with clean text',
    (_locale, path) => {
      const html = render(path)
      expect(html).not.toContain('katex-error')
      const text = visible(html)
      for (const pattern of BROKEN) {
        const at = text.search(pattern)
        expect(at === -1 ? '' : text.slice(Math.max(0, at - 60), at + 60)).toBe(
          '',
        )
      }
    },
  )

  it('shows the same lesson with a slash at the end in both locales', () => {
    for (const locale of LOCALES) {
      expect(visible(render(localizedPath('/gaussian/', locale)))).toBe(
        visible(render(localizedPath('/gaussian', locale))),
      )
    }
  })

  it('links only to pages that exist and preserves ?lang=en on internal links', () => {
    const known = new Set(PATHS)
    for (const locale of LOCALES) {
      for (const path of PATHS) {
        const html = render(localizedPath(path, locale))
        for (const [, attrs = '', rawHref = ''] of html.matchAll(
          /<a([^>]*?)href="([^"]+)"/g,
        )) {
          if (
            rawHref.startsWith('http') ||
            rawHref === '/third-party-licences.md' ||
            rawHref === '#main'
          ) {
            continue
          }
          const [clean = ''] = rawHref.split(/[?#]/)
          expect(known, `${path} (${locale}) links to ${rawHref}`).toContain(
            clean,
          )
          if (locale === 'en' && !attrs.includes('lang="es"')) {
            expect(
              rawHref,
              `${path} (en) internal link missing lang=en: ${rawHref}`,
            ).toContain('lang=en')
          }
        }
      }
    }
    const enGaussian = render('/gaussian?lang=en')
    expect(enGaussian).toContain('lang="es"')
    expect(enGaussian).toContain('lang="en"')
    expect(enGaussian).toContain('aria-current="true"')
    expect(enGaussian).toContain('/gaussian?lang=en#')
  })

  it('renders Spanish by default and English with ?lang=en', () => {
    const esHome = visible(render('/'))
    const enHome = visible(render('/?lang=en'))
    expect(esHome).toContain('Empezar lección 1')
    expect(esHome).toContain('Parte 1. Capacidad')
    expect(enHome).toContain('Start lesson 1')
    expect(enHome).toContain('Part 1. Capacity')
  })
})

describe('problems', () => {
  it('cover every lesson', () => {
    const covered = new Set(PROBLEMS.map((p) => p.lesson))
    expect(UNITS.filter((u) => !covered.has(u.path))).toEqual([])
  })

  it.each(PROBLEMS.map((p) => [p.id, p] as const))(
    '%s stays sound for any numbers in both locales',
    (_id, problem) => {
      for (let set = 0; set < 200; set += 1) {
        const es = problem.build(chooser(set), 'es')
        const en = problem.build(chooser(set), 'en')
        expect(es.parts.length).toBe(en.parts.length)
        for (const [index, esPart] of es.parts.entries()) {
          const enPart = en.parts[index]
          expect(enPart).toBeDefined()
          if (
            esPart.answer.kind === 'number' &&
            enPart?.answer.kind === 'number'
          ) {
            expect(esPart.answer.value).toBeCloseTo(enPart.answer.value, 12)
            expect(esPart.answer.digits).toBe(enPart.answer.digits)
          }
        }
        for (const instance of [es, en]) {
          const { statement, parts } = instance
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
              expect(
                answer.options.filter((o) => o.right === true),
              ).toHaveLength(1)
            }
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
  it.each(LOCALES)('has formulas for every lesson in %s', (locale) => {
    const sections = formulaSectionsFor(locale)
    expect(UNITS.filter((u) => !sections[u.path]?.length)).toEqual([])
  })
})
