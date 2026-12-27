import { useState } from 'react'
import { Chart } from '@/components/Chart.tsx'
import { Segmented, Slider } from '@/components/controls.tsx'
import { Figure, Readout } from '@/components/Figure.tsx'
import { curve } from '@/components/scale.ts'
import { SvgText } from '@/components/SvgText.tsx'
import { clamp, fromDb } from '@/domain/math.ts'
import { svd2, type Matrix2 } from '@/domain/mimo.ts'
import { bestOnlyRate, uniformRate, waterfill } from '@/domain/waterfill.ts'
import { useWidth } from '@/lib/use-width.ts'
import { db, fix, pct } from '@/lib/format.ts'

export function Vessel({
  gains,
  powers,
  level,
  names,
}: {
  readonly gains: ReadonlyArray<number>
  readonly powers: ReadonlyArray<number>
  /** Drawn only when the powers come from water-filling. */
  readonly level?: number
  readonly names: ReadonlyArray<string>
}) {
  const { ref, width } = useWidth()
  const h = 250
  const base = h - 28
  const floors = gains.map((g) => 1 / g)
  const top =
    Math.max(...floors, ...floors.map((f, i) => f + (powers[i] ?? 0))) * 1.16
  const y = (v: number) => base - (v / top) * (base - 16)
  const w = width / gains.length
  return (
    <div ref={ref}>
      <svg
        role="img"
        aria-label="Power poured over channel floors"
        width={width}
        height={h}
        className="chart block max-w-full"
      >
        {floors.map((f, i) => {
          const p = powers[i] ?? 0
          return (
            <g key={i}>
              <rect
                x={i * w}
                y={y(f)}
                width={w - 2}
                height={base - y(f)}
                fill="var(--line-strong)"
              />
              {p > 0 ? (
                <rect
                  x={i * w}
                  y={y(f + p)}
                  width={w - 2}
                  height={y(f) - y(f + p)}
                  fill="var(--power)"
                />
              ) : null}
              <text
                x={i * w + w / 2 - 1}
                y={y(f + p) - 7}
                textAnchor="middle"
                className="label num"
              >
                {p > 0 ? fix(p, 2) : 'dry'}
              </text>
              <text x={i * w + w / 2 - 1} y={h - 8} textAnchor="middle">
                {names[i]}
              </text>
            </g>
          )
        })}
        {level === undefined ? null : (
          <line
            x1={0}
            x2={width}
            y1={y(level)}
            y2={y(level)}
            stroke="var(--ink)"
            strokeWidth="1.5"
            strokeDasharray="3 4"
          />
        )}
      </svg>
      <p className="mt-2 flex flex-wrap gap-x-5 text-[0.9rem]">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-power" /> power given to the
          channel
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-line-strong" /> floor, noise
          divided by gain
        </span>
      </p>
    </div>
  )
}

type Policy = 'water' | 'uniform' | 'best'

const SETS = {
  mixed: [4, 2, 0.8, 0.35],
  similar: [1.3, 1.15, 1, 0.9],
  spread: [10, 1, 0.3, 0.12],
} as const

export function WaterfillFigure() {
  const [set, setSet] = useState<keyof typeof SETS>('mixed')
  const [policy, setPolicy] = useState<Policy>('water')
  const [powerDb, setPowerDb] = useState(3)
  const power = fromDb(powerDb)
  const gains = SETS[set]
  const water = waterfill(gains, power)
  const top = Math.max(...gains)
  const powers =
    policy === 'water'
      ? water.powers
      : policy === 'uniform'
        ? gains.map(() => power / 4)
        : gains.map((g) => (g === top ? power : 0))
  const uniform = uniformRate(gains, power)
  const best = bestOnlyRate(gains, power)
  const rate =
    policy === 'water' ? water.total : policy === 'uniform' ? uniform : best
  return (
    <Figure
      title="Pour power over four parallel channels"
      readouts={
        <>
          <Readout
            label="Rate with this policy"
            value={fix(rate, 3)}
            unit="bits per use"
            tone="power"
          />
          <Readout
            label="Best possible"
            value={fix(water.total, 3)}
            unit="bits per use"
          />
          <Readout label="Policy reaches" value={pct(rate / water.total, 1)} />
          <Readout label="Water level" value={fix(water.level, 3)} />
        </>
      }
      controls={
        <>
          <Segmented
            label="Policy"
            value={policy}
            onChange={setPolicy}
            options={[
              { id: 'water', name: 'Water-filling' },
              { id: 'uniform', name: 'Equal power' },
              { id: 'best', name: 'Best channel only' },
            ]}
          />
          <Segmented
            label="Channel gains"
            value={set}
            onChange={setSet}
            options={[
              { id: 'mixed', name: '4, 2, 0.8, 0.35' },
              { id: 'similar', name: '1.3, 1.15, 1, 0.9' },
              { id: 'spread', name: '10, 1, 0.3, 0.12' },
            ]}
          />
          <Slider
            label="Total power"
            value={powerDb}
            min={-12}
            max={20}
            step={0.5}
            format={(v) => `${fix(v, 1)} dB`}
            onChange={setPowerDb}
          />
        </>
      }
    >
      <Vessel
        gains={gains}
        powers={powers}
        names={gains.map((_, i) => `channel ${i + 1}`)}
        {...(policy === 'water' ? { level: water.level } : {})}
      />
      <div className="mt-5">
        <Chart
          title="Share of the best rate reached by the simple policies"
          height={230}
          x={{ min: -12, max: 20, label: 'Total power, dB' }}
          y={{
            min: 0.4,
            max: 1,
            label: 'Share of the water-filling rate',
            format: (v) => pct(v),
          }}
          readX={(v) => `${fix(v, 1)} dB`}
          readY={(v) => pct(v, 1)}
          series={[
            {
              name: 'Equal power',
              tone: 'peer',
              points: curve(
                (x) =>
                  uniformRate(gains, fromDb(x)) /
                  waterfill(gains, fromDb(x)).total,
                -12,
                20,
              ),
            },
            {
              name: 'Best channel only',
              tone: 'loss',
              dash: true,
              points: curve(
                (x) =>
                  bestOnlyRate(gains, fromDb(x)) /
                  waterfill(gains, fromDb(x)).total,
                -12,
                20,
              ),
            },
          ]}
          verticals={[{ at: powerDb, tone: 'soft' }]}
        />
      </div>
    </Figure>
  )
}

export function MimoFigure() {
  const [h12, setH12] = useState(0.6)
  const [h21, setH21] = useState(-0.2)
  const [h22, setH22] = useState(0.9)
  const [powerDb, setPowerDb] = useState(6)
  const h: Matrix2 = [
    [1, h12],
    [h21, h22],
  ]
  const { s, u, v } = svd2(h)
  const gains = [s[0] ** 2, Math.max(1e-9, s[1] ** 2)]
  const water = waterfill(gains, fromDb(powerDb))
  const { ref, width } = useWidth()
  const panel = Math.min(width / 2, 260)
  const reach = Math.max(1, s[0]) * 1.32
  const unit = panel / 2 / reach
  const angles = Array.from({ length: 73 }, (_, i) => (i * Math.PI) / 36)
  const image = (x: number, y: number) => [
    (h[0][0] * x + h[0][1] * y) * unit,
    -(h[1][0] * x + h[1][1] * y) * unit,
  ]
  const tones = ['var(--rate)', 'var(--peer)']
  return (
    <Figure
      title="Two transmit antennas, two receive antennas"
      readouts={
        <>
          <Readout
            label="Singular values"
            value={`${fix(s[0])} and ${fix(s[1])}`}
          />
          <Readout
            label="Power in stream 1"
            value={fix(water.powers[0] ?? 0)}
            tone="rate"
          />
          <Readout
            label="Power in stream 2"
            value={fix(water.powers[1] ?? 0)}
            tone="peer"
          />
          <Readout
            label="Capacity, both ends know $\mathbf H$"
            value={fix(water.total, 2)}
            unit="bits per use"
          />
          <Readout
            label="Transmitter does not know $\mathbf H$"
            value={fix(uniformRate(gains, fromDb(powerDb)), 2)}
            unit="bits per use"
          />
        </>
      }
      controls={
        <>
          <Slider
            label="$h_{12}$, antenna 2 to antenna 1"
            value={h12}
            min={-1.5}
            max={1.5}
            step={0.1}
            format={(x) => fix(x, 1)}
            onChange={setH12}
          />
          <Slider
            label="$h_{21}$, antenna 1 to antenna 2"
            value={h21}
            min={-1.5}
            max={1.5}
            step={0.1}
            format={(x) => fix(x, 1)}
            onChange={setH21}
          />
          <Slider
            label="$h_{22}$, antenna 2 to antenna 2"
            value={h22}
            min={-1.5}
            max={1.5}
            step={0.1}
            format={(x) => fix(x, 1)}
            onChange={setH22}
          />
          <Slider
            label="Transmit power over noise"
            value={powerDb}
            min={-10}
            max={20}
            step={0.5}
            format={(x) => `${fix(x, 1)} dB`}
            onChange={setPowerDb}
          />
        </>
      }
      note="Here $h_{11} = 1$ and all gains are real, so the picture fits on paper. Complex channels work the same way."
    >
      <div ref={ref}>
        <svg
          role="img"
          aria-label="The channel turns the circle of transmit directions into an ellipse at the receiver"
          width={width}
          height={panel + 24}
          className="chart block max-w-full"
        >
          <text x={width / 4} y={14} textAnchor="middle">
            transmitted
          </text>
          <text x={(3 * width) / 4} y={14} textAnchor="middle">
            received
          </text>
          <g transform={`translate(${width / 4} ${24 + panel / 2})`}>
            <circle r={unit} fill="var(--tint)" stroke="var(--line-strong)" />
            {v.map((d, i) => (
              <g key={i}>
                <line
                  x2={d[0] * unit}
                  y2={-d[1] * unit}
                  stroke={tones[i]}
                  strokeWidth="3"
                />
                <circle
                  cx={d[0] * unit}
                  cy={-d[1] * unit}
                  r="5"
                  fill={tones[i]}
                />
                <SvgText
                  className="label"
                  x={d[0] * unit * 1.25}
                  y={-d[1] * unit * 1.25 + 4}
                  textAnchor="middle"
                >
                  {`$v_${i + 1}$`}
                </SvgText>
              </g>
            ))}
          </g>
          <g transform={`translate(${(3 * width) / 4} ${24 + panel / 2})`}>
            <path
              d={`M${angles
                .map((a) => image(Math.cos(a), Math.sin(a)).join(' '))
                .join('L')}Z`}
              fill="var(--tint)"
              stroke="var(--line-strong)"
            />
            {u.map((d, i) => {
              const r = (s[i] ?? 0) * unit
              return (
                <g key={i}>
                  <line
                    x2={d[0] * r}
                    y2={-d[1] * r}
                    stroke={tones[i]}
                    strokeWidth="3"
                  />
                  <circle cx={d[0] * r} cy={-d[1] * r} r="5" fill={tones[i]} />
                  <SvgText
                    className="label"
                    x={clamp(d[0] * (r + 26), 24 - width / 4, width / 4 - 24)}
                    y={clamp(
                      -d[1] * (r + 26) + 4,
                      12 - panel / 2,
                      panel / 2 - 6,
                    )}
                    textAnchor="middle"
                  >
                    {`$σ_${i + 1} u_${i + 1}$`}
                  </SvgText>
                </g>
              )
            })}
          </g>
        </svg>
      </div>
      <p className="mt-2 text-[0.92rem]">
        Stream 1 sees a gain of {db(gains[0] ?? 0)}, stream 2 of{' '}
        {(s[1] ?? 0) < 1e-3 ? 'nothing at all' : db(gains[1] ?? 0)}.
      </p>
    </Figure>
  )
}

export function DegreesFigure() {
  const [k, setK] = useState(4)
  const [snrDb, setSnrDb] = useState(10)
  const snr = fromDb(snrDb)
  const rate = (n: number) => n * Math.log2(1 + snr / n)
  const limit = snr / Math.LN2
  return (
    <Figure
      title="One power budget split over $K$ equal channels"
      readouts={
        <>
          <Readout
            label={k === 1 ? 'Rate on 1 channel' : `Rate on ${k} channels`}
            value={fix(rate(k), 2)}
            unit="bits per use"
            tone="rate"
          />
          <Readout label="SNR on each" value={db(snr / k)} />
          <Readout label="Limit" value={fix(limit, 2)} unit="bits per use" />
        </>
      }
      controls={
        <>
          <Slider
            label="Channels $K$"
            value={k}
            min={1}
            max={32}
            step={1}
            format={(v) => String(v)}
            onChange={setK}
          />
          <Slider
            label="Total SNR"
            value={snrDb}
            min={-10}
            max={15}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setSnrDb}
          />
        </>
      }
    >
      <Chart
        title="Rate against number of channels"
        height={260}
        x={{
          min: 1,
          max: 32,
          label: 'Channels $K$',
          discrete: true,
          ticks: [1, 8, 16, 24, 32],
        }}
        y={{ min: 0, max: limit * 1.15, label: 'Total bits per use' }}
        readX={(v) => `K = ${Math.round(v)}`}
        series={[
          { name: 'Rate', tone: 'rate', points: curve(rate, 1, 32, 32) },
        ]}
        horizontals={[{ at: limit, label: '$SNR / ln 2$' }]}
        marks={[{ x: k, y: rate(k), tone: 'rate' }]}
      />
    </Figure>
  )
}
