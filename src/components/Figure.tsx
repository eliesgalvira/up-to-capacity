import type { ReactNode } from 'react'
import { toneVar, type Tone } from './scale.ts'
import { T } from './Tex.tsx'

/** A drawing, the numbers it produces and the controls that drive it. */
export function Figure({
  title,
  children,
  readouts,
  controls,
  note,
}: {
  readonly title: string
  readonly children: ReactNode
  readonly readouts?: ReactNode
  readonly controls?: ReactNode
  readonly note?: string
}) {
  return (
    <figure className="my-7 rounded-lg border border-line bg-sheet">
      <figcaption className="border-b border-line px-4 py-3 font-semibold sm:px-5">
        <T>{title}</T>
      </figcaption>
      <div className="px-4 py-4 sm:px-5">{children}</div>
      {readouts === undefined ? null : (
        <dl
          aria-live="polite"
          className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line px-4 py-3.5 sm:grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] sm:px-5"
        >
          {readouts}
        </dl>
      )}
      {controls === undefined ? null : (
        <div className="grid gap-x-8 gap-y-3 rounded-b-lg border-t border-line bg-tint/50 px-4 py-4 sm:grid-cols-2 sm:px-5">
          {controls}
        </div>
      )}
      {note === undefined ? null : (
        <p className="border-t border-line px-4 py-3 text-[0.92rem] leading-normal text-soft sm:px-5">
          <T>{note}</T>
        </p>
      )}
    </figure>
  )
}

export function Readout({
  label,
  value,
  unit,
  tone,
}: {
  readonly label: string
  /** `2^49.3` shows the exponent raised. */
  readonly value: string
  readonly unit?: string
  readonly tone?: Tone
}) {
  const [base, power] = value.split('^')
  return (
    <div className="min-w-0">
      <dt className="flex items-baseline gap-1.5 text-[0.85rem] leading-snug text-soft">
        {tone === undefined ? null : (
          <span
            aria-hidden
            className="inline-block size-2 shrink-0 rounded-full"
            style={{ background: toneVar(tone) }}
          />
        )}
        <span>
          <T>{label}</T>
        </span>
      </dt>
      <dd className="font-mono text-[1.12rem] font-semibold">
        {base}
        {power === undefined ? null : <sup>{power}</sup>}
        {unit === undefined ? null : (
          <span className="ml-1 font-sans text-[0.85rem] font-normal text-soft">
            {unit}
          </span>
        )}
      </dd>
    </div>
  )
}
