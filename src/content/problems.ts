import type { Problem } from './problem-types.ts'
import { PART_ONE } from './problems-capacity.ts'
import { PART_THREE } from './problems-multiuser.ts'
import { PART_TWO } from './problems-wireless.ts'

export const PROBLEMS: ReadonlyArray<Problem> = [
  ...PART_ONE,
  ...PART_TWO,
  ...PART_THREE,
]

export function problemsFor(lesson: string): ReadonlyArray<Problem> {
  return PROBLEMS.filter((p) => p.lesson === lesson)
}
