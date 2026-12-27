import { useMemo, useState } from 'react'
import { Bars } from '@/components/Bars.tsx'
import { Chart } from '@/components/Chart.tsx'
import { Segmented, Slider } from '@/components/controls.tsx'
import { Figure, Readout } from '@/components/Figure.tsx'
import { curve } from '@/components/scale.ts'
import { SvgText } from '@/components/SvgText.tsx'
import {
  ergodic,
  pathGain,
  statePolicies,
  waterfillRayleigh,
} from '@/domain/fading.ts'
import { awgn } from '@/domain/gaussian.ts'
import { clamp, fromDb, toDb } from '@/domain/math.ts'
import { makeRng } from '@/domain/rng.ts'
import { uniformRate, waterfill } from '@/domain/waterfill.ts'
import { useWidth } from '@/lib/use-width.ts'
import { fix, pct } from '@/lib/format.ts'

export function InterleaverFigure() {
  const [mode, setMode] = useState<'plain' | 'interleaved'>('plain')
  const [start, setStart] = useState(5)
  const words = 6
  const size = 5
  const burst = 5
  const wordAt = (t: number) =>
    mode === 'plain' ? Math.floor(t / size) : t % words
  const lost = Array.from(
    { length: words },
    (_, w) =>
      Array.from({ length: words * size }, (_, t) => t).filter(
        (t) => t >= start && t < start + burst && wordAt(t) === w,
      ).length,
  )
  const dead = lost.filter((n) => n > 1).length
  const { ref, width } = useWidth()
  const cell = width / (words * size)
  return (
    <Figure
      title="One deep fade, six codewords of five symbols"
      readouts={
        <>
          <Readout
            label="Most symbols lost by one codeword"
            value={String(Math.max(...lost))}
            unit="of 5"
            tone="loss"
          />
          <Readout
            label="Codewords lost if the code repairs 1 symbol"
            value={String(dead)}
            unit="of 6"
          />
        </>
      }
      controls={
        <>
          <Segmented
            label="Sending order"
            value={mode}
            onChange={setMode}
            options={[
              { id: 'plain', name: 'Codeword by codeword' },
              { id: 'interleaved', name: 'Interleaved' },
            ]}
          />
          <Slider
            label="Fade starts at symbol"
            value={start}
            min={0}
            max={words * size - burst}
            step={1}
            format={(v) => String(v + 1)}
            onChange={setStart}
          />
        </>
      }
    >
      <div ref={ref}>
        <svg
          role="img"
          aria-label="Symbols in sending order, labelled by codeword"
          width={width}
          height={92}
          className="chart block max-w-full"
        >
          {Array.from({ length: words * size }, (_, t) => {
            const bad = t >= start && t < start + burst
            return (
              <g key={t}>
                <rect
                  x={t * cell + 1}
                  y={24}
                  width={cell - 2}
                  height={40}
                  rx={2}
                  fill={bad ? 'var(--loss)' : 'var(--rate-wash)'}
                />
                <text
                  x={(t + 0.5) * cell}
                  y={49}
                  textAnchor="middle"
                  style={{
                    fill: bad ? 'var(--sheet)' : 'var(--ink)',
                    fontSize: cell < 14 ? 9 : 13,
                  }}
                >
                  {'ABCDEF'[wordAt(t)]}
                </text>
              </g>
            )
          })}
          <text
            x={clamp((start + burst / 2) * cell, 38, width - 38)}
            y={16}
            textAnchor="middle"
            className="label"
          >
            deep fade
          </text>
          <text x={0} y={84}>
            time →
          </text>
        </svg>
      </div>
    </Figure>
  )
}

/** Average rate that 4000 codewords see when each spans l fades. */
function codewordRates(l: number, snrDb: number): ReadonlyArray<number> {
  const rng = makeRng(41 + l)
  return Array.from({ length: 4000 }, () => {
    let total = 0
    for (let i = 0; i < l; i += 1) {
      total += awgn(fromDb(snrDb) * rng.exponential())
    }
    return total / l
  })
}

export function AveragingFigure() {
  const [logL, setLogL] = useState(3)
  const [snrDb, setSnrDb] = useState(10)
  const [share, setShare] = useState(0.8)
  const l = 2 ** logL
  const snr = fromDb(snrDb)
  const mean = ergodic(snr)
  const rate = share * mean
  const draws = useMemo(() => codewordRates(l, snrDb), [l, snrDb])
  const out = draws.filter((d) => d < rate).length / draws.length
  const top = Math.max(2 * mean, 1)
  const bins = 48
  const counts = Array.from({ length: bins }, () => 0)
  for (const d of draws) {
    const b = Math.min(bins - 1, Math.floor((d / top) * bins))
    counts[b] = (counts[b] ?? 0) + 1 / draws.length
  }
  const peak = Math.max(...counts) * 1.45
  return (
    <Figure
      title="Average rate offered by a codeword that spans $L$ fades"
      readouts={
        <>
          <Readout
            label="Codewords lost"
            value={out === 0 ? '< 0.03%' : pct(out, 1)}
            tone="loss"
          />
          <Readout label="Rate sent" value={fix(rate, 2)} unit="b/s/Hz" />
          <Readout
            label="Ergodic capacity"
            value={fix(mean, 2)}
            unit="b/s/Hz"
            tone="rate"
          />
        </>
      }
      controls={
        <>
          <Slider
            label="Fades per codeword $L$"
            value={logL}
            min={0}
            max={8}
            step={1}
            format={(v) => String(2 ** v)}
            onChange={setLogL}
          />
          <Slider
            label="Rate as a share of ergodic capacity"
            value={share}
            min={0.2}
            max={1.4}
            step={0.01}
            format={(v) => pct(v)}
            onChange={setShare}
          />
          <Slider
            label="Mean SNR"
            value={snrDb}
            min={-10}
            max={30}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setSnrDb}
          />
        </>
      }
      note="Histogram of 4000 simulated codewords in Rayleigh fading."
    >
      <Chart
        title="Histogram of the average rate offered to a codeword"
        x={{ min: 0, max: top, label: 'Average of $log_2(1+γ|h|^2)$, b/s/Hz' }}
        y={{
          min: 0,
          max: peak,
          label: 'Share of codewords',
          format: (v) => pct(v),
        }}
        series={[]}
        under={(s) =>
          counts.map((c, i) => {
            const x0 = (i / bins) * top
            const x1 = ((i + 1) / bins) * top
            return (
              <rect
                key={i}
                x={s.x(x0)}
                width={Math.max(1, s.x(x1) - s.x(x0) - 1)}
                y={s.y(c)}
                height={s.bottom - s.y(c)}
                fill={(x0 + x1) / 2 < rate ? 'var(--loss)' : 'var(--rate)'}
              />
            )
          })
        }
        verticals={[
          { at: rate, label: 'rate sent', labelY: 0 },
          { at: mean, label: '$C_{erg}$', tone: 'soft', labelY: 0.12 },
        ]}
      />
    </Figure>
  )
}

export function ErgodicFigure() {
  const [k, setK] = useState(1)
  const [snrDb, setSnrDb] = useState(15)
  const snr = fromDb(snrDb)
  const c = ergodic(snr, k)
  const ref = awgn(k * snr)
  const lossDb = toDb((k * snr) / (2 ** c - 1))
  return (
    <Figure
      title="Ergodic capacity of Rayleigh fading"
      readouts={
        <>
          <Readout
            label="Ergodic capacity"
            value={fix(c, 3)}
            unit="b/s/Hz"
            tone="rate"
          />
          <Readout label="No fading" value={fix(ref, 3)} unit="b/s/Hz" />
          <Readout
            label="Rate lost"
            value={fix(ref - c, 3)}
            unit="b/s/Hz"
            tone="loss"
          />
          <Readout
            label="Same loss in power"
            value={fix(lossDb, 2)}
            unit="dB"
          />
        </>
      }
      controls={
        <>
          <Slider
            label="Receive antennas $K$"
            value={k}
            min={1}
            max={8}
            step={1}
            format={(v) => String(v)}
            onChange={setK}
          />
          <Slider
            label="Mean SNR per antenna"
            value={snrDb}
            min={-15}
            max={30}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setSnrDb}
          />
        </>
      }
    >
      <Chart
        title="Ergodic capacity against SNR"
        x={{ min: -15, max: 30, label: 'Mean SNR per antenna, dB' }}
        y={{ min: 0, max: Math.ceil(awgn(k * 1000)), label: 'b/s/Hz' }}
        readX={(v) => `${fix(v, 1)} dB`}
        series={[
          {
            name: k === 1 ? 'No fading' : `No fading, ${k} antennas`,
            tone: 'ink',
            dash: true,
            points: curve((x) => awgn(k * fromDb(x)), -15, 30, 46),
          },
          {
            name: 'Ergodic capacity',
            tone: 'rate',
            points: curve((x) => ergodic(fromDb(x), k), -15, 30, 46),
          },
          ...(k === 1
            ? []
            : [
                {
                  name:
                    k === 2
                      ? 'No fading, 1 antenna'
                      : `No fading, ${k - 1} antennas`,
                  tone: 'soft' as const,
                  dash: true,
                  thin: true,
                  points: curve((x) => awgn((k - 1) * fromDb(x)), -15, 30, 46),
                },
              ]),
        ]}
        marks={[{ x: snrDb, y: c, tone: 'rate' }]}
      />
    </Figure>
  )
}

export function TwoStateFigure() {
  const [bad, setBad] = useState(0.3)
  const [d, setD] = useState(0.1)
  const [snrDb, setSnrDb] = useState(3)
  const snr = fromDb(snrDb)
  const policies = statePolicies(
    [
      { gain: 1, prob: 1 - bad },
      { gain: d, prob: bad },
    ],
    snr,
  )
  const inverseMean = 1 - bad + bad / d
  const top = Math.max(policies.awgn, policies.waterfilling, policies.noCsit)
  const powerRows = [
    { label: 'Equal power', good: snr, weak: snr },
    {
      label: 'Inversion',
      good: snr / inverseMean,
      weak: snr / inverseMean / d,
    },
    {
      label: 'Water-filling',
      good: policies.powers[0] ?? 0,
      weak: policies.powers[1] ?? 0,
    },
  ]
  const powerTop = Math.max(...powerRows.flatMap((r) => [r.good, r.weak]))
  return (
    <Figure
      title="A channel that is either good or poor"
      readouts={
        <>
          <Readout
            label="No fading, same mean gain"
            value={fix(policies.awgn, 3)}
            unit="b/s/Hz"
          />
          <Readout
            label="Poor state under water-filling"
            value={
              (policies.powers[1] ?? 0) > 0 ? 'gets power' : 'stays silent'
            }
          />
          <Readout
            label="Gain of channel knowledge"
            value={`+${pct(policies.waterfilling / policies.noCsit - 1, 1)}`}
          />
        </>
      }
      controls={
        <>
          <Slider
            label="Time in the poor state"
            value={bad}
            min={0.05}
            max={0.9}
            step={0.01}
            format={(v) => pct(v)}
            onChange={setBad}
          />
          <Slider
            label="Gain in the poor state (good state: 1)"
            value={d}
            min={0.01}
            max={1}
            step={0.01}
            format={(v) => fix(v)}
            onChange={setD}
          />
          <Slider
            label="Mean transmit SNR"
            value={snrDb}
            min={-15}
            max={20}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setSnrDb}
          />
        </>
      }
    >
      <p className="mb-2 text-[0.92rem] text-soft">Rate, b/s/Hz</p>
      <Bars
        max={top}
        rows={[
          {
            label: 'Equal power',
            segments: [{ value: policies.noCsit, tone: 'rate' }],
            value: fix(policies.noCsit, 3),
          },
          {
            label: 'Inversion',
            segments: [{ value: policies.inversion, tone: 'rate' }],
            value: fix(policies.inversion, 3),
          },
          {
            label: 'Water-filling',
            segments: [{ value: policies.waterfilling, tone: 'rate' }],
            value: fix(policies.waterfilling, 3),
          },
        ]}
      />
      <p className="mt-6 mb-2 text-[0.92rem] text-soft">
        Transmit SNR while in each state
      </p>
      <Bars
        max={powerTop}
        rows={powerRows.flatMap((r) => [
          {
            label: `${r.label}, good`,
            segments: [{ value: r.good, tone: 'power' as const }],
            value: fix(r.good, 2),
          },
          {
            label: `${r.label}, poor`,
            segments: [{ value: r.weak, tone: 'power' as const, faint: true }],
            value: fix(r.weak, 2),
          },
        ])}
      />
    </Figure>
  )
}

export function TimeWaterFigure() {
  const [snrDb, setSnrDb] = useState(-10)
  const snr = fromDb(snrDb)
  const curves = useMemo(() => {
    const xs = (f: (s: number) => number) =>
      curve((x) => f(fromDb(x)) / awgn(fromDb(x)), -20, 20, 41)
    return {
      water: xs((s) => waterfillRayleigh(s).capacity),
      equal: xs((s) => ergodic(s)),
    }
  }, [])
  const water = waterfillRayleigh(snr)
  const equal = ergodic(snr)
  return (
    <Figure
      title="Rayleigh fading, relative to a channel that never fades"
      readouts={
        <>
          <Readout
            label="Water-filling in time"
            value={fix(water.capacity, 3)}
            unit="b/s/Hz"
            tone="power"
          />
          <Readout
            label="Equal power"
            value={fix(equal, 3)}
            unit="b/s/Hz"
            tone="rate"
          />
          <Readout label="No fading" value={fix(awgn(snr), 3)} unit="b/s/Hz" />
          <Readout label="Time spent silent" value={pct(water.silent)} />
        </>
      }
      controls={
        <Slider
          label="Mean SNR"
          value={snrDb}
          min={-20}
          max={20}
          step={1}
          format={(v) => `${fix(v, 0)} dB`}
          onChange={setSnrDb}
        />
      }
    >
      <Chart
        title="Capacity with and without channel knowledge, relative to no fading"
        x={{ min: -20, max: 20, label: 'Mean SNR, dB' }}
        y={{
          min: 0,
          max: 4,
          label: 'Capacity over the no-fading capacity',
          format: (v) => `×${v}`,
        }}
        readX={(v) => `${fix(v, 1)} dB`}
        readY={(v) => `×${fix(v)}`}
        series={[
          {
            name: 'Water-filling in time',
            tone: 'power',
            points: curves.water,
          },
          {
            name: 'Equal power',
            tone: 'rate',
            dash: true,
            points: curves.equal,
          },
        ]}
        horizontals={[{ at: 1, label: 'no fading' }]}
        marks={[{ x: snrDb, y: water.capacity / awgn(snr), tone: 'power' }]}
      />
    </Figure>
  )
}

const ECHOES = [
  { delay: 0, amplitude: 0.7, phase: 0.2 },
  { delay: 0.4, amplitude: 0.55, phase: 2.6 },
  { delay: 1, amplitude: 0.45, phase: 4.4 },
]

export function OfdmFigure() {
  const [snrDb, setSnrDb] = useState(5)
  const [spread, setSpread] = useState(3)
  const n = 48
  const power = fromDb(snrDb) * n
  const gains = Array.from({ length: n }, (_, i) =>
    Math.max(
      1e-3,
      pathGain(
        ECHOES.map((e) => ({ ...e, delay: e.delay * spread })),
        i / n,
      ),
    ),
  )
  const water = waterfill(gains, power)
  const uniform = uniformRate(gains, power)
  const { ref, width } = useWidth()
  const h = 240
  const base = h - 24
  const top = Math.min(
    Math.max(...gains.map((g) => 1 / g), water.level),
    water.level * 2.2,
  )
  const y = (v: number) => base - (Math.min(v, top) / top) * (base - 12)
  const w = width / n
  return (
    <Figure
      title="Water-filling over 48 subcarriers"
      readouts={
        <>
          <Readout
            label="Water-filling"
            value={fix(water.total / n, 3)}
            unit="b/s/Hz"
            tone="power"
          />
          <Readout
            label="Equal power"
            value={fix(uniform / n, 3)}
            unit="b/s/Hz"
          />
          <Readout
            label="Subcarriers in use"
            value={`${water.active} of ${n}`}
          />
        </>
      }
      controls={
        <>
          <Slider
            label="Mean SNR"
            value={snrDb}
            min={-15}
            max={25}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setSnrDb}
          />
          <Slider
            label="Delay spread times bandwidth"
            value={spread}
            min={0}
            max={8}
            step={0.25}
            format={(v) => fix(v)}
            onChange={setSpread}
          />
        </>
      }
    >
      <div ref={ref}>
        <svg
          role="img"
          aria-label="Power poured over the inverse channel gain across frequency"
          width={width}
          height={h}
          className="chart block max-w-full"
        >
          {gains.map((g, i) => {
            const f = 1 / g
            const p = water.powers[i] ?? 0
            return (
              <g key={i}>
                <rect
                  x={i * w}
                  width={w - 1}
                  y={y(f)}
                  height={base - y(f)}
                  fill="var(--line-strong)"
                />
                {p > 0 ? (
                  <rect
                    x={i * w}
                    width={w - 1}
                    y={y(f + p)}
                    height={y(f) - y(f + p)}
                    fill="var(--power)"
                  />
                ) : null}
              </g>
            )
          })}
          <SvgText x={width} y={h - 5} textAnchor="end">
            subcarrier →
          </SvgText>
        </svg>
      </div>
      <p className="mt-2 flex flex-wrap gap-x-5 text-[0.9rem]">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-power" /> power
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-line-strong" /> floor{' '}
          <span className="font-mono">1/|H|²</span>
        </span>
      </p>
    </Figure>
  )
}
