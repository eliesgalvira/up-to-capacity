import { useMemo, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { problemsFor } from '@/content/problems.ts'
import { UNITS, unitAt } from '@/content/units.ts'
import { useTitle } from '@/lib/use-title.ts'
import { StickyLessonNav, type TocItem } from './StickyLessonNav.tsx'
import { T } from './Tex.tsx'

export interface LessonSubsection {
  readonly id: string
  readonly title: string
}

export interface LessonSection {
  readonly id: string
  readonly title: string
  readonly subsections?: ReadonlyArray<LessonSubsection>
  readonly body: ReactNode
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

  const tocItems = useMemo<ReadonlyArray<TocItem>>(() => {
    const items: Array<TocItem> = []
    for (const s of sections) {
      items.push({ id: s.id, title: s.title, depth: 1 })
      for (const sub of s.subsections ?? []) {
        items.push({ id: sub.id, title: sub.title, depth: 2 })
      }
    }
    if (problems.length > 0) {
      items.push({ id: 'lesson-problems', title: 'Problems', depth: 1 })
      for (const p of problems) {
        items.push({ id: `problem-${p.id}`, title: p.title, depth: 2 })
      }
    }
    return items
  }, [sections, problems])

  return (
    <>
      <StickyLessonNav items={tocItems} variant="mobile" />
      <div className="mx-auto max-w-[74rem] px-4 sm:px-6 xl:grid xl:grid-cols-[minmax(0,46rem)_16rem] xl:justify-between xl:gap-14">
        <article className="mx-auto w-full max-w-[46rem] min-w-0 pt-10 xl:mx-0">
          <p className="text-soft">Lesson {unit?.number} of 12</p>
          <h1 className="mt-1 text-[2rem] leading-tight sm:text-[2.5rem]">
            {unit?.title}
          </h1>
          <p className="mt-4 text-[1.2rem] leading-relaxed">
            <T>{lead}</T>
          </p>
          {sections.map((s) => (
            <section
              key={s.id}
              id={s.id}
              className="mt-12 scroll-mt-8 xl:scroll-mt-0"
            >
              <h2 className="mb-4 text-[1.55rem] leading-tight">
                <T>{s.title}</T>
              </h2>
              <div className="lesson-body">{s.body}</div>
            </section>
          ))}
          {problems.length === 0 ? null : (
            <section
              id="lesson-problems"
              className="mt-14 scroll-mt-8 xl:scroll-mt-0"
            >
              <h2 className="text-[1.55rem] leading-tight">Problems</h2>
              <ul className="mt-4 border-t border-line">
                {problems.map((p) => (
                  <li
                    key={p.id}
                    id={`problem-${p.id}`}
                    className="scroll-mt-8 border-b border-line xl:scroll-mt-0"
                  >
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
          <StickyLessonNav items={tocItems} variant="desktop" />
        </aside>
      </div>
    </>
  )
}
