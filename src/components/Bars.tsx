import { toneVar, type Tone } from './scale.ts'
import { T } from './Tex.tsx'

export interface BarSegment {
  readonly value: number
  readonly tone: Tone
  readonly name?: string
  readonly faint?: boolean
}

export interface BarRow {
  readonly label: string
  /** Empty space before the first segment, in data units. */
  readonly offset?: number
  readonly segments: ReadonlyArray<BarSegment>
  readonly value: string
}

/** Horizontal bars on a shared zero, with the number at the end of each row. */
export function Bars({
  rows,
  max,
  labelWidth = '7.5rem',
}: {
  readonly rows: ReadonlyArray<BarRow>
  readonly max: number
  readonly labelWidth?: string
}) {
  const share = (v: number) => `${Math.min(100, (100 * v) / max)}%`
  return (
    <ul className="space-y-2.5">
      {rows.map((row) => (
        <li
          key={row.label}
          className="grid items-center gap-x-3 text-[0.95rem]"
          style={{ gridTemplateColumns: `${labelWidth} minmax(0,1fr) 4.4rem` }}
        >
          <span className="leading-snug">
            <T>{row.label}</T>
          </span>
          <span className="flex h-6 rounded-sm bg-tint">
            <span style={{ width: share(row.offset ?? 0) }} />
            {row.segments.map((s, i) => (
              <span
                key={`${i}${s.name ?? ''}`}
                title={s.name}
                className="h-full overflow-hidden border-r-2 border-sheet last:rounded-r-sm last:border-r-0"
                style={{
                  width: share(s.value),
                  background: toneVar(s.tone),
                  opacity: s.faint === true ? 0.4 : 1,
                }}
              />
            ))}
          </span>
          <span className="text-right font-mono font-semibold">
            {row.value}
          </span>
        </li>
      ))}
    </ul>
  )
}
