import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { problemsFor } from '@/content/problems.ts'
import { UNITS, unitAt } from '@/content/units.ts'
import { useTitle } from '@/lib/use-title.ts'
import { T } from './Tex.tsx'

export interface LessonSection {
  readonly id: string
  readonly title: string
  readonly body: ReactNode
}

function Contents({
  sections,
}: {
  readonly sections: ReadonlyArray<LessonSection>
}) {
  return (
    <ol className="space-y-1.5 text-[0.95rem] leading-snug">
      {sections.map((s) => (
        <li key={s.id}>
          <Link to={`#${s.id}`} className="hover:underline">
            <T>{s.title}</T>
          </Link>
        </li>
      ))}
    </ol>
  )
}

export function Lesson({
  lead,
  sections,
}: {
  readonly lead: string
  readonly sections: ReadonlyArray<LessonSection>
}) {
  const pathname = useLocation().pathname.replace(/\/+$/, '')
  const unit = unitAt(pathname) ?? UNITS[0]
  const index = UNITS.findIndex((u) => u === unit)
  const previous = UNITS[index - 1]
  const next = UNITS[index + 1]
  const problems = problemsFor(pathname)
  useTitle(unit?.title ?? '')

  return (
    <div className="mx-auto max-w-[74rem] px-4 sm:px-6 xl:grid xl:grid-cols-[minmax(0,46rem)_15rem] xl:justify-between xl:gap-14">
      <article className="mx-auto w-full max-w-[46rem] min-w-0 pt-10 xl:mx-0">
        <p className="text-soft">Lesson {unit?.number} of 12</p>
        <h1 className="mt-1 text-[2rem] leading-tight sm:text-[2.5rem]">
          {unit?.title}
        </h1>
        <p className="mt-4 text-[1.2rem] leading-relaxed">
          <T>{lead}</T>
        </p>
        <details className="mt-6 rounded-lg border border-line bg-sheet xl:hidden">
          <summary className="flex items-baseline gap-2.5 px-4 py-2.5 font-semibold">
            <span
              aria-hidden
              className="chevron inline-block text-soft transition-transform"
            >
              ▸
            </span>
            In this lesson
          </summary>
          <div className="border-t border-line px-4 py-3">
            <Contents sections={sections} />
          </div>
        </details>
        {sections.map((s) => (
          <section key={s.id} id={s.id} className="mt-12">
            <h2 className="mb-4 text-[1.55rem] leading-tight">
              <T>{s.title}</T>
            </h2>
            <div className="lesson-body">{s.body}</div>
          </section>
        ))}
        {problems.length === 0 ? null : (
          <section className="mt-14">
            <h2 className="text-[1.55rem] leading-tight">Problems</h2>
            <ul className="mt-4 border-t border-line">
              {problems.map((p) => (
                <li key={p.id} className="border-b border-line">
                  <Link
                    to={`/problems/${p.id}`}
                    className="block py-3 hover:underline"
                  >
                    <span className="font-semibold">{p.title}</span>
                    <span className="block text-soft">
                      <T>{p.summary}</T>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <nav
          aria-label="Lessons"
          className="mt-14 grid grid-cols-2 gap-x-6 border-t border-line-strong pt-5"
        >
          {previous === undefined ? (
            <span />
          ) : (
            <Link to={previous.path} className="hover:underline">
              <span className="block text-[0.92rem] text-soft">Previous</span>
              <span className="font-semibold">{previous.title}</span>
            </Link>
          )}
          {next === undefined ? (
            <Link to="/problems" className="text-right hover:underline">
              <span className="block text-[0.92rem] text-soft">Next</span>
              <span className="font-semibold">Problems</span>
            </Link>
          ) : (
            <Link to={next.path} className="text-right hover:underline">
              <span className="block text-[0.92rem] text-soft">Next</span>
              <span className="font-semibold">{next.title}</span>
            </Link>
          )}
        </nav>
      </article>
      <aside className="hidden xl:block">
        <nav
          aria-label="In this lesson"
          className="sticky top-14 max-h-[calc(100dvh-3.5rem)] overflow-y-auto pt-12 pb-8"
        >
          <p className="mb-3 font-semibold">In this lesson</p>
          <Contents sections={sections} />
        </nav>
      </aside>
    </div>
  )
}
