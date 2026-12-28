import { useId, type ReactNode } from 'react'
import { T } from './Tex.tsx'

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  readonly label: string
  readonly value: number
  readonly min: number
  readonly max: number
  readonly step: number
  readonly onChange: (value: number) => void
  readonly format: (value: number) => string
}) {
  const id = useId()
  const fill = `${(100 * (value - min)) / (max - min)}%`
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-[0.95rem]">
        <label htmlFor={id}>
          <T>{label}</T>
        </label>
        <output htmlFor={id} className="font-mono font-semibold">
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="slider"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        style={{ '--fill': fill }}
        onChange={(event) => {
          onChange(Number(event.currentTarget.value))
        }}
      />
    </div>
  )
}

export function Segmented<A extends string>({
  label,
  value,
  options,
  onChange,
}: {
  readonly label: string
  readonly value: A
  readonly options: ReadonlyArray<{ readonly id: A; readonly name: string }>
  readonly onChange: (value: A) => void
}) {
  const name = useId()
  return (
    <fieldset className="min-w-0 sm:col-span-2">
      <legend className="mb-1.5 text-[0.95rem]">
        <T>{label}</T>
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <label
            key={option.id}
            className="cursor-pointer rounded-md border border-line-strong bg-sheet px-3 py-1.5 text-[0.95rem] leading-snug has-checked:border-ink has-checked:bg-ink has-checked:text-page has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-rate"
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              checked={option.id === value}
              onChange={() => {
                onChange(option.id)
              }}
            />
            <T>{option.name}</T>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Button({
  children,
  onClick,
  strong = false,
  disabled = false,
}: {
  readonly children: ReactNode
  readonly onClick: () => void
  readonly strong?: boolean
  readonly disabled?: boolean
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`rounded-md border px-3.5 py-1.5 text-[0.95rem] disabled:cursor-default disabled:opacity-45 ${
        strong
          ? 'border-ink bg-ink text-page'
          : 'border-line-strong bg-sheet hover:border-ink'
      }`}
    >
      {children}
    </button>
  )
}
