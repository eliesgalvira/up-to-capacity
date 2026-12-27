import { Link, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/controls.tsx'
import { T } from '@/components/Tex.tsx'
import type { Problem } from '@/content/problem-types.ts'
import { PROBLEMS } from '@/content/problems.ts'
import { PARTS, unitAt } from '@/content/units.ts'
import { makeRng } from '@/domain/rng.ts'
import { useTitle } from '@/lib/use-title.ts'

interface Draw {
  readonly problem: Problem
  readonly set: number
}

/** Four different problems with fresh numbers, repeatable from the seed. */
function drawExam(scope: string, seed: number): ReadonlyArray<Draw> {
  const rng = makeRng(seed)
  const pools =
    scope === 'part1'
      ? [1, 1, 1, 1].map(() => PROBLEMS.filter((p) => p.part === 1))
      : [1, 2, 2, 3].map((part) => PROBLEMS.filter((p) => p.part === part))
  const taken = new Set<string>()
  return pools.flatMap((pool) => {
    const [first, ...rest] = pool.filter((p) => !taken.has(p.id))
    if (first === undefined) {
      return []
    }
    const problem = rng.pick([first, ...rest])
    taken.add(problem.id)
    return [{ problem, set: 1 + Math.floor(rng.uniform() * 500) }]
  })
}

function Row({
  problem,
  set,
}: {
  readonly problem: Problem
  readonly set?: number
}) {
  return (
    <li className="border-b border-line">
      <Link
        to={`/problems/${problem.id}${set === undefined ? '' : `?set=${set}`}`}
        className="group block py-3 sm:grid sm:grid-cols-[minmax(0,1fr)_14rem] sm:items-baseline sm:gap-6"
      >
        <span>
          <span className="font-semibold group-hover:underline">
            {problem.title}
          </span>
          <span className="block text-soft">
            <T>{problem.summary}</T>
          </span>
        </span>
        <span className="hidden text-[0.95rem] text-soft sm:block">
          {unitAt(problem.lesson)?.title}
        </span>
      </Link>
    </li>
  )
}

export function ProblemsPage() {
  useTitle('Problems')
  const [params, setParams] = useSearchParams()
  const scope = params.get('exam')
  const seed = Number(params.get('seed') ?? '1') || 1
  const start = (next: string) => {
    setParams({
      exam: next,
      seed: String(1 + Math.floor(Math.random() * 99999)),
    })
  }
  return (
    <div className="mx-auto max-w-[56rem] px-4 pt-10 sm:px-6">
      <h1 className="text-[2rem] leading-tight sm:text-[2.5rem]">Problems</h1>
      <p className="mt-4 max-w-[42rem] text-[1.15rem]">
        {PROBLEMS.length} problems with several parts each. Every one has hints,
        a worked solution and a button that changes the numbers.
      </p>
      <section className="mt-8 rounded-lg border border-line-strong bg-sheet px-4 py-4 sm:px-5">
        <h2 className="text-[1.2rem]">Practice exam</h2>
        <p className="mt-1">Four problems drawn at random with new numbers.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            strong={scope === 'part1'}
            onClick={() => {
              start('part1')
            }}
          >
            Part 1 only
          </Button>
          <Button
            strong={scope === 'all'}
            onClick={() => {
              start('all')
            }}
          >
            All three parts
          </Button>
        </div>
        {scope === null ? null : (
          <ol className="mt-4 border-t border-line">
            {drawExam(scope, seed).map((d) => (
              <Row key={d.problem.id} problem={d.problem} set={d.set} />
            ))}
          </ol>
        )}
      </section>
      {PARTS.map((part, i) => (
        <section key={part.name} className="mt-12">
          <h2 className="border-b border-line-strong pb-2 text-[1.4rem]">
            {part.name}
          </h2>
          <ul>
            {PROBLEMS.filter((p) => p.part === i + 1).map((p) => (
              <Row key={p.id} problem={p} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
