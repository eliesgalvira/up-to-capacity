import { useId, useState, type PointerEvent, type ReactNode } from 'react'
import { useLocale } from '@/lib/locale-context.ts'
import { useWidth } from '@/lib/use-width.ts'
import {
  formatTick,
  invert,
  makeTicks,
  position,
  toneVar,
  valueAt,
  type Axis,
  type Point,
  type Scale,
  type Tone,
} from './scale.ts'
import { SvgText } from './SvgText.tsx'
import { T } from './Tex.tsx'

export interface Series {
  readonly name: string
  readonly tone: Tone
  readonly points: ReadonlyArray<Point>
  readonly dash?: boolean
  readonly thin?: boolean
  /** Fill down to the bottom axis. */
  readonly area?: boolean
}

export interface Mark {
  readonly x: number
  readonly y: number
  readonly tone: Tone
  readonly label?: string
  readonly place?: 'left' | 'right' | 'above' | 'below'
  readonly hollow?: boolean
}

export interface Guide {
  readonly at: number
  readonly label?: string
  readonly tone?: Tone
  /** Share of the plot height, 0 at the top, where the label sits. */
  readonly labelY?: number
}

interface ChartProps {
  readonly title: string
  readonly x: Axis
  readonly y: Axis
  readonly series: ReadonlyArray<Series>
  readonly marks?: ReadonlyArray<Mark>
  readonly verticals?: ReadonlyArray<Guide>
  readonly horizontals?: ReadonlyArray<Guide>
  readonly height?: number
  /** Drawn under the curves. */
  readonly under?: (scale: Scale) => ReactNode
  /** Drawn over the curves. */
  readonly over?: (scale: Scale) => ReactNode
  readonly readX?: (value: number) => string
  readonly readY?: (value: number) => string
  /** Curves traced by a parameter have no single y per x: no crosshair. */
  readonly parametric?: boolean
  readonly legend?: boolean
}

const AVERAGE_DIGIT = 7.4

function path(points: ReadonlyArray<Point>, scale: Scale): string {
  return points
    .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y))
    .map(
      ([x, y], i) =>
        `${i === 0 ? 'M' : 'L'}${scale.x(x).toFixed(1)} ${scale.y(y).toFixed(1)}`,
    )
    .join('')
}

function defaultRead(value: number): string {
  return Number(value.toPrecision(3)).toString().replace('-', '−')
}

export function LegendSwatch({
  tone,
  dash = false,
}: {
  readonly tone: Tone
  readonly dash?: boolean | undefined
}) {
  return (
    <svg width="22" height="10" aria-hidden className="shrink-0">
      <line
        x1="1"
        x2="21"
        y1="5"
        y2="5"
        stroke={toneVar(tone)}
        strokeWidth="2.5"
        strokeDasharray={dash ? '5 4' : undefined}
      />
    </svg>
  )
}

export function Chart({
  title,
  x,
  y,
  series,
  marks = [],
  verticals = [],
  horizontals = [],
  height = 320,
  under,
  over,
  readX,
  readY = defaultRead,
  parametric = false,
  legend = series.length > 1,
}: ChartProps) {
  const { t } = useLocale()
  const { ref, width } = useWidth()
  const clip = useId()
  const [hover, setHover] = useState<number | null>(null)

  const h = width < 480 ? Math.min(height, 290) : height
  const yTicks = makeTicks(y, 5)
  const xTicks = makeTicks(x, width < 480 ? 5 : 8)
  const longest = Math.max(...yTicks.map((t) => formatTick(y, t).length))
  const left = Math.round(12 + longest * AVERAGE_DIGIT)
  const right = width - 14
  const top = 30
  const bottom = h - 44
  const scale: Scale = {
    x: (v) => left + position(x, v) * (right - left),
    y: (v) => bottom - position(y, v) * (bottom - top),
    left,
    right,
    top,
    bottom,
    width,
  }

  const samples =
    x.discrete === true
      ? Array.from({ length: x.max - x.min + 1 }, (_, i) => x.min + i)
      : null
  const interactive = !parametric && series.length > 0
  const onMove = (event: PointerEvent<SVGRectElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const share = (event.clientX - box.left) / box.width
    const at = invert(x, Math.min(1, Math.max(0, share)))
    setHover(samples === null ? at : Math.round(at))
  }
  const formatX = readX ?? ((v: number) => defaultRead(v))
  const hits =
    hover === null
      ? []
      : series.flatMap((s) => {
          const value = valueAt(s.points, hover)
          return value === null ? [] : [{ ...s, value }]
        })
  const tableXs =
    samples === null
      ? Array.from({ length: 7 }, (_, i) => invert(x, i / 6))
      : samples.length <= 12
        ? samples
        : Array.from(
            { length: 8 },
            (_, i) => samples[Math.round((i * (samples.length - 1)) / 7)] ?? 0,
          )

  return (
    <div>
      {legend ? (
        <ul className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-[0.9rem]">
          {series.map((s) => (
            <li key={s.name} className="flex items-center gap-2">
              <LegendSwatch tone={s.tone} dash={s.dash} />
              <span>
                <T>{s.name}</T>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <div ref={ref} className="relative">
        <svg
          role="img"
          aria-label={title}
          width={width}
          height={h}
          className="chart block max-w-full"
        >
          <defs>
            <clipPath id={clip}>
              <rect
                x={left}
                y={top - 1}
                width={right - left}
                height={bottom - top + 2}
              />
            </clipPath>
          </defs>
          {yTicks.map((t) => (
            <g key={t}>
              <line
                x1={left}
                x2={right}
                y1={scale.y(t)}
                y2={scale.y(t)}
                stroke="var(--line)"
              />
              <text
                className="num"
                x={left - 7}
                y={scale.y(t) + 4}
                textAnchor="end"
              >
                {formatTick(y, t)}
              </text>
            </g>
          ))}
          {xTicks.map((t) => (
            <g key={t}>
              <line
                x1={scale.x(t)}
                x2={scale.x(t)}
                y1={bottom}
                y2={bottom + 5}
                stroke="var(--line-strong)"
              />
              <text
                className="num"
                x={scale.x(t)}
                y={bottom + 19}
                textAnchor="middle"
              >
                {formatTick(x, t)}
              </text>
            </g>
          ))}
          <SvgText x={0} y={14}>
            {y.label}
          </SvgText>
          <SvgText x={right} y={h - 5} textAnchor="end">
            {x.label}
          </SvgText>
          <g clipPath={`url(#${clip})`}>
            {under?.(scale)}
            {series.map((s) =>
              s.area === true ? (
                <path
                  key={s.name}
                  d={`${path(s.points, scale)}L${scale.x(s.points.at(-1)?.[0] ?? 0)} ${bottom}L${scale.x(s.points[0]?.[0] ?? 0)} ${bottom}Z`}
                  fill={toneVar(s.tone)}
                  opacity={0.16}
                />
              ) : null,
            )}
            {series.map((s) => (
              <path
                key={s.name}
                d={path(s.points, scale)}
                fill="none"
                stroke={toneVar(s.tone)}
                strokeWidth={s.thin === true ? 1.5 : 2.5}
                strokeDasharray={s.dash === true ? '7 5' : undefined}
                strokeLinejoin="round"
              />
            ))}
          </g>
          <line
            x1={left}
            x2={right}
            y1={bottom}
            y2={bottom}
            stroke="var(--line-strong)"
          />
          {horizontals.map((g) => (
            <g key={`${g.label ?? ''}${g.at}`}>
              <line
                x1={left}
                x2={right}
                y1={scale.y(g.at)}
                y2={scale.y(g.at)}
                stroke={toneVar(g.tone ?? 'ink')}
                strokeWidth="1.5"
                strokeDasharray="3 4"
              />
              {g.label === undefined ? null : (
                <SvgText
                  className="label"
                  x={right - 4}
                  y={scale.y(g.at) - 7}
                  textAnchor="end"
                >
                  {g.label}
                </SvgText>
              )}
            </g>
          ))}
          {verticals.map((g) => {
            const px = scale.x(g.at)
            const flip = px > left + (right - left) * 0.62
            return (
              <g key={`${g.label ?? ''}${g.at}`}>
                <line
                  x1={px}
                  x2={px}
                  y1={top}
                  y2={bottom}
                  stroke={toneVar(g.tone ?? 'ink')}
                  strokeWidth="1.5"
                  strokeDasharray="3 4"
                />
                {g.label === undefined ? null : (
                  <SvgText
                    className="label"
                    x={px + (flip ? -7 : 7)}
                    y={top + 14 + (g.labelY ?? 0) * (bottom - top)}
                    textAnchor={flip ? 'end' : 'start'}
                  >
                    {g.label}
                  </SvgText>
                )}
              </g>
            )
          })}
          {over?.(scale)}
          {marks.map((m) => {
            const px = scale.x(m.x)
            const py = scale.y(m.y)
            const place =
              m.place ?? (px > left + (right - left) * 0.7 ? 'left' : 'right')
            const dx = place === 'left' ? -11 : place === 'right' ? 11 : 0
            const dy = place === 'above' ? -12 : place === 'below' ? 22 : 4
            return (
              <g key={`${m.label ?? ''}${m.tone}${m.x}-${m.y}`}>
                <circle
                  cx={px}
                  cy={py}
                  r="6"
                  fill={m.hollow === true ? 'var(--sheet)' : toneVar(m.tone)}
                  stroke={m.hollow === true ? toneVar(m.tone) : 'var(--sheet)'}
                  strokeWidth={m.hollow === true ? 3 : 2}
                />
                {m.label === undefined ? null : (
                  <SvgText
                    className="label"
                    x={px + dx}
                    y={py + dy}
                    textAnchor={dx < 0 ? 'end' : dx > 0 ? 'start' : 'middle'}
                  >
                    {m.label}
                  </SvgText>
                )}
              </g>
            )
          })}
          {hover === null ? null : (
            <g pointerEvents="none">
              <line
                x1={scale.x(hover)}
                x2={scale.x(hover)}
                y1={top}
                y2={bottom}
                stroke="var(--ink)"
                strokeWidth="1"
              />
              {hits.map((s) => {
                const cy = scale.y(s.value)
                return cy < top - 1 || cy > bottom + 1 ? null : (
                  <circle
                    key={s.name}
                    cx={scale.x(hover)}
                    cy={cy}
                    r="4.5"
                    fill={toneVar(s.tone)}
                    stroke="var(--sheet)"
                    strokeWidth="2"
                  />
                )
              })}
            </g>
          )}
          {interactive ? (
            <rect
              x={left}
              y={top}
              width={right - left}
              height={bottom - top}
              fill="transparent"
              style={{ touchAction: 'pan-y' }}
              onPointerMove={onMove}
              onPointerDown={onMove}
              onPointerLeave={() => {
                setHover(null)
              }}
            />
          ) : null}
        </svg>
        {hover === null || hits.length === 0 ? null : (
          <div
            className="pointer-events-none absolute z-10 rounded-md border border-line-strong bg-sheet px-2.5 py-1.5 text-[0.82rem] leading-snug"
            style={{
              top: top + 4,
              // On the roomier side of the crosshair, and never past the edge.
              ...(scale.x(hover) > width / 2
                ? { right: width - scale.x(hover) + 10 }
                : { left: scale.x(hover) + 10 }),
              maxWidth: Math.min(
                250,
                Math.max(scale.x(hover), width - scale.x(hover)) - 10,
              ),
            }}
          >
            <div className="font-mono text-soft">{formatX(hover)}</div>
            {hits.map((s) => (
              <div key={s.name} className="flex items-center gap-2">
                <LegendSwatch tone={s.tone} dash={s.dash} />
                <span className="font-mono font-semibold whitespace-nowrap">
                  {readY(s.value)}
                </span>
                <span className="min-w-0 truncate">
                  <T>{s.name}</T>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      {interactive ? (
        <details className="mt-1 text-[0.85rem]">
          <summary className="inline-flex items-center gap-1.5 text-soft hover:text-ink">
            <span className="chevron inline-block transition-transform">▸</span>
            {t('Tabla de valores', 'Table of values')}
          </summary>
          <div className="scroll-x mt-2">
            <table className="w-full border-collapse font-mono">
              <thead>
                <tr className="text-left text-soft">
                  <th className="border-b border-line py-1 pr-4 font-normal">
                    x
                  </th>
                  {series.map((s) => (
                    <th
                      key={s.name}
                      className="border-b border-line py-1 pr-4 font-sans font-normal"
                    >
                      <T>{s.name}</T>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableXs.map((v) => (
                  <tr key={v}>
                    <td className="py-0.5 pr-4 whitespace-nowrap">
                      {formatX(v)}
                    </td>
                    {series.map((s) => {
                      const value = valueAt(s.points, v)
                      return (
                        <td
                          key={s.name}
                          className="py-0.5 pr-4 whitespace-nowrap"
                        >
                          {value === null ? '' : readY(value)}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ) : null}
    </div>
  )
}
