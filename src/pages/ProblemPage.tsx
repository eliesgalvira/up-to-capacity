import { useId, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/controls.tsx'
import { Eq, T } from '@/components/Tex.tsx'
import {
  chooser,
  isCorrect,
  parseAnswer,
  type Problem,
  type ProblemPart,
} from '@/content/problem-types.ts'
import { PROBLEMS } from '@/content/problems.ts'
import { unitAt } from '@/content/units.ts'
import { fix } from '@/lib/format.ts'
import { LocalizedLink as Link } from '@/lib/locale.tsx'
import { useLocale } from '@/lib/locale-context.ts'
import { useTitle } from '@/lib/use-title.ts'
import { NotFoundPage } from './NotFoundPage.tsx'

type Verdict = 'right' | 'wrong' | 'unreadable'

function NumberAnswer({
  answer,
}: {
  readonly answer: Extract<ProblemPart['answer'], { kind: 'number' }>
}) {
  const { t } = useLocale()
  const { value, unit, digits } = answer
  const id = useId()
  const [text, setText] = useState('')
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  return (
    <form
      className="mt-4"
      onSubmit={(event) => {
        event.preventDefault()
        const given = parseAnswer(text)
        setVerdict(
          given === null
            ? 'unreadable'
            : isCorrect(given, answer)
              ? 'right'
              : 'wrong',
        )
      }}
    >
      <label htmlFor={id} className="sr-only">
        {unit === ''
          ? t('Tu respuesta', 'Your answer')
          : t(`Tu respuesta en ${unit}`, `Your answer in ${unit}`)}
      </label>
      <div className="flex flex-wrap items-center gap-2.5">
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={text}
          onChange={(event) => {
            setText(event.currentTarget.value)
            setVerdict(null)
          }}
          className="w-32 rounded-md border border-line-strong bg-sheet px-3 py-1.5 font-mono"
        />
        {unit === '' ? null : <span className="text-soft">{unit}</span>}
        <button
          type="submit"
          className="rounded-md border border-ink bg-ink px-3.5 py-1.5 text-[0.95rem] text-page"
        >
          {t('Comprobar', 'Check')}
        </button>
        <p aria-live="polite" className="text-[0.98rem]">
          {verdict === null ? null : verdict === 'right' ? (
            <span className="font-semibold text-power-ink">
              {t('Correcto', 'Correct')} ({fix(value, digits)}
              {unit === '' ? '' : ` ${unit}`})
            </span>
          ) : verdict === 'wrong' ? (
            <span className="font-semibold text-loss-ink">
              {t('Incorrecto', 'Incorrect')}
            </span>
          ) : (
            <span className="text-loss-ink">
              {t(
                'Escribe un número (p. ej. 0.75, 3/4 o 75%)',
                'Enter a number (e.g. 0.75, 3/4, or 75%)',
              )}
            </span>
          )}
        </p>
      </div>
    </form>
  )
}

function ChoiceAnswer({
  options,
}: {
  readonly options: Extract<
    ProblemPart['answer'],
    { kind: 'choice' }
  >['options']
}) {
  const { t } = useLocale()
  const [picked, setPicked] = useState<number | null>(null)
  const reply = picked === null ? undefined : options[picked]
  return (
    <div className="mt-4">
      <div className="flex flex-col gap-2">
        {options.map((option, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={picked === i}
            onClick={() => {
              setPicked(i)
            }}
            className={`rounded-md border px-3.5 py-2 text-left leading-snug ${
              picked !== i
                ? 'border-line-strong bg-sheet hover:border-ink'
                : option.right === true
                  ? 'border-power bg-power-wash'
                  : 'border-loss bg-loss-wash'
            }`}
          >
            <T>{option.text}</T>
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-3">
        {reply === undefined ? null : (
          <>
            <strong className="font-semibold">
              {reply.right === true ? t('Correcto. ', 'Correct. ') : 'No. '}
            </strong>
            <T>{reply.reply}</T>
          </>
        )}
      </p>
    </div>
  )
}

function Part({
  part,
  index,
}: {
  readonly part: ProblemPart
  readonly index: number
}) {
  const { t } = useLocale()
  const [hint, setHint] = useState(false)
  const [solution, setSolution] = useState(false)
  const { answer } = part
  return (
    <li className="border-t border-line-strong pt-5 pb-8">
      <div className="flex gap-3">
        <span className="font-mono font-semibold text-soft">
          {'abcdef'[index]}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">
            <T>{part.ask}</T>
          </h2>
          {answer.kind === 'number' ? (
            <NumberAnswer answer={answer} />
          ) : (
            <ChoiceAnswer
              // Two or three options in a fixed rotation, so the right one moves.
              options={[
                ...answer.options.slice(index % answer.options.length),
                ...answer.options.slice(0, index % answer.options.length),
              ]}
            />
          )}
          {/* Above the hint: inline fractions reach over the line they sit in. */}
          <div className="relative z-1 mt-3 flex gap-2">
            <Button
              onClick={() => {
                setHint(!hint)
              }}
            >
              {hint ? t('Ocultar pista', 'Hide hint') : t('Pista', 'Hint')}
            </Button>
            <Button
              onClick={() => {
                setSolution(!solution)
              }}
            >
              {solution
                ? t('Ocultar solución', 'Hide solution')
                : t('Solución', 'Solution')}
            </Button>
          </div>
          {hint ? (
            <p className="mt-4">
              <T>{part.hint}</T>
            </p>
          ) : null}
          {solution ? (
            <div className="mt-4 rounded-lg border border-line bg-sheet px-4 py-4 sm:px-5">
              <ol className="space-y-3">
                {part.solution.map((step) => (
                  <li key={step.say}>
                    <T>{step.say}</T>
                    {step.tex === undefined ? null : <Eq>{step.tex}</Eq>}
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>
      </div>
    </li>
  )
}

/** The next set whose statement differs, since few givens can repeat. */
function nextSet(problem: Problem, set: number): number {
  const statement = (n: number) =>
    problem.build(chooser(n), 'en').statement.join()
  const now = statement(set)
  let next = set + 1
  while (next < set + 100 && statement(next) === now) {
    next += 1
  }
  return next
}

export function ProblemPage() {
  const { locale, t } = useLocale()
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const problem = PROBLEMS.find((p) => p.id === id)
  const set = Math.max(0, Math.floor(Number(params.get('set') ?? '0')) || 0)
  useTitle(problem?.title[locale] ?? t('Problema', 'Problem'))
  if (problem === undefined) {
    return <NotFoundPage />
  }
  const instance = problem.build(chooser(set), locale)
  const lesson = unitAt(problem.lesson, locale)
  const index = PROBLEMS.indexOf(problem)
  const next = PROBLEMS[index + 1]
  return (
    <div className="mx-auto max-w-[46rem] px-4 pt-10 sm:px-6">
      <p className="text-soft">
        <Link to="/problems" className="hover:underline">
          {t('Problemas', 'Problems')}
        </Link>
        {t(`, lección ${lesson?.number}: `, `, lesson ${lesson?.number}: `)}
        <Link to={problem.lesson} className="hover:underline">
          {lesson?.title}
        </Link>
      </p>
      <h1 className="mt-1 text-[2rem] leading-tight sm:text-[2.4rem]">
        {problem.title[locale]}
      </h1>
      <div className="mt-5 space-y-3 text-[1.1rem]">
        {instance.statement.map((line) => (
          <p key={line}>
            <T>{line}</T>
          </p>
        ))}
      </div>
      <div className="mt-5 mb-8">
        <Button
          onClick={() => {
            setParams((prev) => {
              const updated = new URLSearchParams(prev)
              updated.set('set', String(nextSet(problem, set)))
              return updated
            })
          }}
        >
          {t('Nuevos números', 'New numbers')}
        </Button>
      </div>
      <ol key={`${problem.id}-${set}`}>
        {instance.parts.map((part, i) => (
          <Part key={i} part={part} index={i} />
        ))}
      </ol>
      {next === undefined ? null : (
        <p className="border-t border-line-strong pt-5 text-right">
          <Link to={`/problems/${next.id}`} className="hover:underline">
            <span className="block text-[0.92rem] text-soft">
              {t('Siguiente problema', 'Next problem')}
            </span>
            <span className="font-semibold">{next.title[locale]}</span>
          </Link>
        </p>
      )}
    </div>
  )
}
