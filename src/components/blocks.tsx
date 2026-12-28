import { useId, useState, type ReactNode } from 'react'
import { useLocale } from '@/lib/locale-context.ts'
import { Eq, T } from './Tex.tsx'

/** A result worth remembering, with the condition it needs. */
export function Result({
  name,
  tex,
  when,
}: {
  readonly name: string
  readonly tex: string
  readonly when?: string
}) {
  return (
    <div className="my-6 rounded-lg border border-line-strong bg-sheet px-4 pt-3 pb-3 sm:px-5">
      <p className="text-[0.92rem] font-semibold">{name}</p>
      <Eq>{tex}</Eq>
      {when === undefined ? null : (
        <p className="text-[0.95rem] leading-normal text-soft">
          <T>{when}</T>
        </p>
      )}
    </div>
  )
}

export interface DerivationStep {
  readonly say: string
  readonly tex?: string
}

export function Derivation({
  title,
  steps,
}: {
  readonly title: string
  readonly steps: ReadonlyArray<DerivationStep>
}) {
  return (
    <details className="my-6 rounded-lg border border-line bg-sheet">
      <summary className="flex items-baseline gap-2.5 px-4 py-3 font-semibold sm:px-5">
        <span
          aria-hidden
          className="chevron inline-block text-soft transition-transform"
        >
          ▸
        </span>
        <span>
          <T>{title}</T>
        </span>
      </summary>
      <ol className="space-y-3 border-t border-line px-4 py-4 sm:px-5">
        {steps.map((step) => (
          <li key={step.say}>
            <T>{step.say}</T>
            {step.tex === undefined ? null : <Eq>{step.tex}</Eq>}
          </li>
        ))}
      </ol>
    </details>
  )
}

/** Something people lose marks on. */
export function Slip({ children }: { readonly children: string }) {
  const { t } = useLocale()
  return (
    <div className="my-6 rounded-lg border border-loss/50 bg-loss-wash/60 px-4 py-3 sm:px-5">
      <p className="text-[0.92rem] font-semibold text-loss-ink">
        {t('Error frecuente', 'Common mistake')}
      </p>
      <p>
        <T>{children}</T>
      </p>
    </div>
  )
}

export interface AskOption {
  readonly text: string
  readonly reply: string
  readonly right?: boolean
}

/** One question with a reply for every option, right or wrong. */
export function Ask({
  question,
  options: written,
}: {
  readonly question: string
  /** Written with the right one first. Shown in a fixed rotation. */
  readonly options: ReadonlyArray<AskOption>
}) {
  const { t } = useLocale()
  const [turn] = useState(() => question.length % written.length)
  const indexed = written.map((option, originalIndex) => ({
    option,
    originalIndex,
  }))
  const options = [...indexed.slice(turn), ...indexed.slice(0, turn)]
  const [picked, setPicked] = useState<number | null>(null)
  const id = useId()
  const reply = picked === null ? undefined : written[picked]
  return (
    <div
      role="group"
      aria-labelledby={id}
      className="my-6 rounded-lg border border-line-strong px-4 py-4 sm:px-5"
    >
      <p id={id} className="font-semibold">
        <T>{question}</T>
      </p>
      <div className="mt-3 flex flex-col gap-2">
        {options.map(({ option, originalIndex }) => {
          const chosen = picked === originalIndex
          const tone = !chosen
            ? 'border-line-strong bg-sheet hover:border-ink'
            : option.right === true
              ? 'border-power bg-power-wash'
              : 'border-loss bg-loss-wash'
          return (
            <button
              key={originalIndex}
              type="button"
              aria-pressed={chosen}
              onClick={() => {
                setPicked(originalIndex)
              }}
              className={`rounded-md border px-3.5 py-2 text-left leading-snug ${tone}`}
            >
              <T>{option.text}</T>
            </button>
          )
        })}
      </div>
      <div aria-live="polite">
        {reply === undefined ? null : (
          <p className="mt-3">
            <strong className="font-semibold">
              {reply.right === true ? t('Correcto. ', 'Correct. ') : 'No. '}
            </strong>
            <T>{reply.reply}</T>
          </p>
        )}
      </div>
    </div>
  )
}

export function Table({
  head,
  rows,
}: {
  readonly head: ReadonlyArray<string>
  readonly rows: ReadonlyArray<ReadonlyArray<string>>
}) {
  return (
    <div className="scroll-x my-5">
      <table className="w-full border-collapse text-[0.92rem] sm:text-[0.98rem]">
        <thead>
          <tr>
            {head.map((cell) => (
              <th
                key={cell}
                className="border-b border-line-strong py-2 pr-3 text-left sm:pr-5 align-bottom font-semibold"
              >
                <T>{cell}</T>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.join()}>
              {row.map((cell, i) => (
                <td
                  key={`${i}${cell}`}
                  className="border-b border-line py-2 pr-3 align-top sm:pr-5"
                >
                  <T>{cell}</T>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Sub({
  id,
  children,
}: {
  readonly id?: string
  readonly children: ReactNode
}) {
  return (
    <h3
      id={id}
      className="mt-8 scroll-mt-8 text-[1.2rem] leading-snug xl:scroll-mt-0"
    >
      {children}
    </h3>
  )
}
