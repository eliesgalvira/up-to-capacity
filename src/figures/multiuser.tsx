import { useMemo, useState } from 'react'
import { Bars } from '@/components/Bars.tsx'
import { Chart } from '@/components/Chart.tsx'
import { Button, Segmented, Slider } from '@/components/controls.tsx'
import { Figure, Readout } from '@/components/Figure.tsx'
import { curve, type Point, type Tone } from '@/components/scale.ts'
import { selectionPdf, harmonic, ergodic } from '@/domain/fading.ts'
import { awgn } from '@/domain/gaussian.ts'
import { fromDb, linspace, sum, toDb } from '@/domain/math.ts'
import {
  cdmaSum,
  downlinkFdmaBest,
  downlinkSuperposition,
  onOff,
  rateSplit,
  schedule,
  sicRates,
  sicSum,
  sumNoCsit,
  sumOpportunistic,
  uplinkFdma,
  uplinkRegion,
  type RatePair,
  type Scheduler,
} from '@/domain/multiuser.ts'
import { makeRng } from '@/domain/rng.ts'
import { useWidth } from '@/lib/use-width.ts'
import { fix, pct } from '@/lib/format.ts'

type UplinkScheme = 'first1' | 'first2' | 'share' | 'split' | 'fdma' | 'noise'

export function UplinkFigure() {
  const [p1, setP1] = useState(12)
  const [p2, setP2] = useState(5)
  const [scheme, setScheme] = useState<UplinkScheme>('first1')
  const [knob, setKnob] = useState(0.5)
  const s1 = fromDb(p1)
  const s2 = fromDb(p2)
  const r = uplinkRegion(s1, s2)
  const mix = (a: RatePair, b: RatePair): RatePair => ({
    r1: knob * a.r1 + (1 - knob) * b.r1,
    r2: knob * a.r2 + (1 - knob) * b.r2,
  })
  const point: RatePair =
    scheme === 'first1'
      ? r.b
      : scheme === 'first2'
        ? r.a
        : scheme === 'share'
          ? mix(r.a, r.b)
          : scheme === 'split'
            ? rateSplit(s1, s2, 1 - knob)
            : scheme === 'fdma'
              ? uplinkFdma(s1, s2, knob)
              : r.c
  const total = point.r1 + point.r2
  const fdma = linspace(0, 1, 81).map((a): Point => {
    const f = uplinkFdma(s1, s2, a)
    return [f.r1, f.r2]
  })
  const max = Math.max(r.r1Max, r.r2Max) * 1.12
  const knobLabel =
    scheme === 'share'
      ? 'Time decoding user 2 first'
      : scheme === 'split'
        ? 'Share of user 1 power decoded last'
        : 'Share of the band for user 1'
  return (
    <Figure
      title="Rates two users can reach at one base station"
      readouts={
        <>
          <Readout
            label="User 1"
            value={fix(point.r1, 2)}
            unit="b/s/Hz"
            tone="rate"
          />
          <Readout
            label="User 2"
            value={fix(point.r2, 2)}
            unit="b/s/Hz"
            tone="peer"
          />
          <Readout label="Sum" value={fix(total, 2)} unit="b/s/Hz" />
          <Readout
            label="Largest equal rate"
            value={fix(r.symmetric, 2)}
            unit="b/s/Hz each"
          />
          <Readout
            label="Sum reaches"
            value={pct(total / r.sum, 1)}
            unit="of the limit"
          />
        </>
      }
      controls={
        <>
          <Segmented
            label="Scheme"
            value={scheme}
            onChange={setScheme}
            options={[
              { id: 'first1', name: 'SIC, user 1 first' },
              { id: 'first2', name: 'SIC, user 2 first' },
              { id: 'share', name: 'Time sharing' },
              { id: 'split', name: 'Rate splitting' },
              { id: 'fdma', name: 'FDMA' },
              { id: 'noise', name: 'Other user as noise' },
            ]}
          />
          <Slider
            label="Received SNR of user 1"
            value={p1}
            min={-10}
            max={30}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setP1}
          />
          <Slider
            label="Received SNR of user 2"
            value={p2}
            min={-10}
            max={30}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setP2}
          />
          {scheme === 'share' || scheme === 'split' || scheme === 'fdma' ? (
            <Slider
              label={knobLabel}
              value={knob}
              min={0}
              max={1}
              step={0.01}
              format={(v) => pct(v)}
              onChange={setKnob}
            />
          ) : null}
        </>
      }
    >
      <Chart
        title="Uplink capacity region of two users"
        height={380}
        parametric
        x={{ min: 0, max, label: '$R_1$, b/s/Hz' }}
        y={{ min: 0, max, label: '$R_2$, b/s/Hz' }}
        series={[{ name: 'FDMA', tone: 'ink', dash: true, points: fdma }]}
        legend
        under={(s) => (
          <path
            d={`M${s.x(0)} ${s.y(0)}L${s.x(0)} ${s.y(r.r2Max)}L${s.x(r.b.r1)} ${s.y(r.b.r2)}L${s.x(r.a.r1)} ${s.y(r.a.r2)}L${s.x(r.r1Max)} ${s.y(0)}Z`}
            fill="var(--rate-wash)"
            stroke="var(--rate)"
            strokeWidth="2.5"
          />
        )}
        marks={[
          {
            x: r.b.r1,
            y: r.b.r2,
            tone: 'soft',
            hollow: true,
            label: 'B',
            place: 'above',
          },
          {
            x: r.a.r1,
            y: r.a.r2,
            tone: 'soft',
            hollow: true,
            label: 'A',
            place: 'right',
          },
          { x: point.r1, y: point.r2, tone: 'loss' },
        ]}
      />
    </Figure>
  )
}

export function SicOrderFigure() {
  const [order, setOrder] = useState<'strong' | 'weak'>('strong')
  const [gap, setGap] = useState(8)
  const db = [18, 18 - gap, 18 - 2 * gap]
  const snrs = db.map(fromDb)
  const alone = snrs.map(awgn)
  const sequence = order === 'strong' ? [0, 1, 2] : [2, 1, 0]
  const rates = sicRates(sequence.map((i) => snrs[i] ?? 0))
  const rateOf = (user: number) => rates[sequence.indexOf(user)] ?? 0
  const max = Math.max(...alone)
  return (
    <Figure
      title="Three users, decoded one after another"
      readouts={
        <>
          <Readout label="Sum rate" value={fix(sum(rates), 3)} unit="b/s/Hz" />
          <Readout
            label="Weakest user keeps"
            value={pct(rateOf(2) / (alone[2] ?? 1), 1)}
            unit="of its solo rate"
          />
          <Readout
            label="Strongest user keeps"
            value={pct(rateOf(0) / (alone[0] ?? 1), 1)}
            unit="of its solo rate"
          />
        </>
      }
      controls={
        <>
          <Segmented
            label="Decode first"
            value={order}
            onChange={setOrder}
            options={[
              { id: 'strong', name: 'The strongest' },
              { id: 'weak', name: 'The weakest' },
            ]}
          />
          <Slider
            label="Step between users"
            value={gap}
            min={0}
            max={12}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setGap}
          />
        </>
      }
    >
      <Bars
        max={max}
        labelWidth="8.4rem"
        rows={[0, 1, 2].map((i) => ({
          label: `User ${i + 1}, ${fix(db[i] ?? 0, 0)} dB`,
          segments: [
            { value: rateOf(i), tone: 'rate' as const, name: 'rate' },
            {
              value: (alone[i] ?? 0) - rateOf(i),
              tone: 'loss' as const,
              faint: true,
              name: 'given up to interference',
            },
          ],
          value: fix(rateOf(i), 2),
        }))}
      />
      <p className="mt-3 flex flex-wrap gap-x-5 text-[0.9rem]">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-rate" /> rate, b/s/Hz
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-loss/40" /> given up to
          interference
        </span>
      </p>
    </Figure>
  )
}

export function CdmaFigure() {
  const [k, setK] = useState(8)
  const [snrDb, setSnrDb] = useState(5)
  const snr = fromDb(snrDb)
  return (
    <Figure
      title="Sum rate of $K$ equal users"
      readouts={
        <>
          <Readout
            label="Interference cancelled"
            value={fix(sicSum(snr, k), 2)}
            unit="b/s/Hz"
            tone="rate"
          />
          <Readout
            label="Interference as noise"
            value={fix(cdmaSum(snr, k), 2)}
            unit="b/s/Hz"
            tone="loss"
          />
          <Readout
            label="Limit for many users, $\log_2 e$"
            value="1.44"
            unit="b/s/Hz"
          />
        </>
      }
      controls={
        <>
          <Slider
            label="Users $K$"
            value={k}
            min={1}
            max={40}
            step={1}
            format={(v) => String(v)}
            onChange={setK}
          />
          <Slider
            label="Received SNR of each user"
            value={snrDb}
            min={-15}
            max={15}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setSnrDb}
          />
        </>
      }
    >
      <Chart
        title="Sum rate against number of users"
        height={290}
        x={{
          min: 1,
          max: 40,
          label: 'Users $K$',
          ticks: [1, 10, 20, 30, 40],
          discrete: true,
        }}
        y={{
          min: 0,
          max: Math.max(2, sicSum(snr, 40) * 1.08),
          label: 'b/s/Hz',
        }}
        readX={(v) => `K = ${Math.round(v)}`}
        series={[
          {
            name: 'Successive cancellation',
            tone: 'rate',
            points: curve((n) => sicSum(snr, n), 1, 40, 40),
          },
          {
            name: 'Others treated as noise (CDMA)',
            tone: 'loss',
            points: curve((n) => cdmaSum(snr, n), 1, 40, 40),
          },
        ]}
        horizontals={[{ at: Math.LOG2E, tone: 'soft', label: '$log_2 e$' }]}
        verticals={[{ at: k, tone: 'soft' }]}
      />
    </Figure>
  )
}

export function DownlinkFigure() {
  const [g1Db, setG1] = useState(20)
  const [g2Db, setG2] = useState(0)
  const [alpha, setAlpha] = useState(0.1)
  const strong = fromDb(Math.max(g1Db, g2Db))
  const weak = fromDb(Math.min(g1Db, g2Db))
  const p = downlinkSuperposition(strong, weak, alpha)
  const f = downlinkFdmaBest(strong, weak, p.r2)
  const noma = linspace(0, 1, 101).map((a): Point => {
    const x = downlinkSuperposition(strong, weak, a ** 3)
    return [x.r1, x.r2]
  })
  const fdma = linspace(0, 1, 61).map((t): Point => {
    const x = downlinkFdmaBest(strong, weak, t * awgn(weak))
    return [x.r1, x.r2]
  })
  return (
    <Figure
      title="Rates one base station can give to two users"
      readouts={
        <>
          <Readout
            label="Strong user"
            value={fix(p.r1, 2)}
            unit="b/s/Hz"
            tone="rate"
          />
          <Readout
            label="Weak user"
            value={fix(p.r2, 2)}
            unit="b/s/Hz"
            tone="peer"
          />
          <Readout
            label="Weak user keeps"
            value={pct(p.r2 / awgn(weak))}
            unit="of its solo rate"
          />
          <Readout
            label="Strong user with best FDMA"
            value={fix(f.r1, 2)}
            unit="b/s/Hz"
          />
        </>
      }
      controls={
        <>
          <Slider
            label="Power share of the strong user $\alpha$"
            value={alpha}
            min={0}
            max={1}
            step={0.01}
            format={(v) => pct(v)}
            onChange={setAlpha}
          />
          <Slider
            label="SNR of user 1"
            value={g1Db}
            min={-5}
            max={40}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setG1}
          />
          <Slider
            label="SNR of user 2"
            value={g2Db}
            min={-5}
            max={40}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setG2}
          />
        </>
      }
      note="The strong user is whichever of the two has the higher SNR. Both SNRs assume all the base station power."
    >
      <Chart
        title="Downlink rate regions"
        height={360}
        parametric
        legend
        x={{ min: 0, max: awgn(strong) * 1.08, label: 'Strong user, b/s/Hz' }}
        y={{ min: 0, max: awgn(weak) * 1.12, label: 'Weak user, b/s/Hz' }}
        series={[
          { name: 'Superposition with SIC', tone: 'rate', points: noma },
          { name: 'Best FDMA', tone: 'ink', dash: true, points: fdma },
          {
            name: 'Time sharing',
            tone: 'soft',
            thin: true,
            points: [
              [0, awgn(weak)],
              [awgn(strong), 0],
            ],
          },
        ]}
        under={(s) => (
          <path
            d={`M${s.x(0)} ${s.y(0)}${noma.map(([x, y]) => `L${s.x(x)} ${s.y(y)}`).join('')}Z`}
            fill="var(--rate-wash)"
          />
        )}
        marks={[
          { x: f.r1, y: f.r2, tone: 'ink', hollow: true },
          { x: p.r1, y: p.r2, tone: 'loss' },
        ]}
      />
    </Figure>
  )
}

const QUADRANTS = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
] as const

export function CloudFigure() {
  const [alpha, setAlpha] = useState(0.15)
  const [nearDb, setNear] = useState(22)
  const [farDb, setFar] = useState(8)
  const { ref, width } = useWidth()
  const stacked = width < 460
  const panel = stacked ? Math.min(width, 280) : Math.min((width - 24) / 2, 320)
  const a = Math.sqrt(alpha / 2)
  const b = Math.sqrt((1 - alpha) / 2)
  const points = QUADRANTS.flatMap(([bx, by]) =>
    QUADRANTS.map(([ax, ay], i) => ({
      x: bx * b + ax * a,
      y: by * b + ay * a,
      satellite: i,
    })),
  )
  const cloud = (snrDb: number, seed: number) => {
    const rng = makeRng(seed)
    const sigma = Math.sqrt(1 / fromDb(snrDb) / 2)
    return points.flatMap((p) =>
      Array.from({ length: 24 }, () => ({
        x: p.x + sigma * rng.normal(),
        y: p.y + sigma * rng.normal(),
        satellite: p.satellite,
      })),
    )
  }
  const unit = panel / 2 / 1.9
  const tones = ['var(--rate)', 'var(--peer)', 'var(--power)', 'var(--loss)']
  const draw = (snrDb: number, seed: number, name: string) => (
    <g>
      <text x={panel / 2} y={14} textAnchor="middle" className="label">
        {name}
      </text>
      <g transform={`translate(${panel / 2} ${24 + panel / 2})`}>
        <rect
          x={-panel / 2}
          y={-panel / 2}
          width={panel}
          height={panel}
          fill="var(--tint)"
          opacity="0.5"
        />
        <line x1={-panel / 2} x2={panel / 2} stroke="var(--line-strong)" />
        <line y1={-panel / 2} y2={panel / 2} stroke="var(--line-strong)" />
        {cloud(snrDb, seed).map((c, i) =>
          Math.abs(c.x) < 1.88 && Math.abs(c.y) < 1.88 ? (
            <circle
              key={i}
              cx={c.x * unit}
              cy={-c.y * unit}
              r="1.8"
              fill={tones[c.satellite]}
              opacity="0.75"
            />
          ) : null,
        )}
        {points.map((p, i) => (
          <circle
            key={i}
            cx={p.x * unit}
            cy={-p.y * unit}
            r="3.4"
            fill="var(--ink)"
            stroke="var(--sheet)"
          />
        ))}
      </g>
    </g>
  )
  const far = (snr: number) => awgn(((1 - alpha) * snr) / (1 + alpha * snr))
  return (
    <Figure
      title="Two QPSK streams added on one carrier"
      readouts={
        <>
          <Readout
            label="Weak user's stream, limit"
            value={fix(far(fromDb(farDb)), 2)}
            unit="b/s/Hz"
          />
          <Readout
            label="Same stream at the strong user"
            value={fix(far(fromDb(nearDb)), 2)}
            unit="b/s/Hz"
          />
          <Readout
            label="Strong user's stream, limit"
            value={fix(awgn(alpha * fromDb(nearDb)), 2)}
            unit="b/s/Hz"
          />
        </>
      }
      controls={
        <>
          <Slider
            label="Power share of the strong user $\alpha$"
            value={alpha}
            min={0}
            max={0.4}
            step={0.01}
            format={(v) => pct(v)}
            onChange={setAlpha}
          />
          <Slider
            label="SNR of the strong user"
            value={nearDb}
            min={10}
            max={35}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={(v) => {
              setNear(v)
              setFar(Math.min(farDb, v))
            }}
          />
          <Slider
            label="SNR of the weak user"
            value={farDb}
            min={0}
            max={20}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={(v) => {
              setFar(v)
              setNear(Math.max(nearDb, v))
            }}
          />
        </>
      }
      note="The quadrant carries the weak user's two bits. The position inside the quadrant, shown by colour, carries the strong user's two bits. Limits are capacities with Gaussian codes, so they can exceed the 2 bits of QPSK."
    >
      <div ref={ref}>
        <svg
          role="img"
          aria-label="Received constellation at the strong and at the weak user"
          width={width}
          height={stacked ? 2 * panel + 60 : panel + 26}
          className="chart block max-w-full"
        >
          <g
            transform={`translate(${stacked ? (width - panel) / 2 : (width - 2 * panel - 24) / 2} 0)`}
          >
            {draw(nearDb, 3, 'at the strong user')}
          </g>
          <g
            transform={
              stacked
                ? `translate(${(width - panel) / 2} ${panel + 34})`
                : `translate(${(width + 24) / 2} 0)`
            }
          >
            {draw(farDb, 9, 'at the weak user')}
          </g>
        </svg>
      </div>
    </Figure>
  )
}

const USER_COUNTS = [1, 2, 4, 8, 16, 32] as const

export function SumCapacityFigure() {
  const [snrDb, setSnrDb] = useState(0)
  const [logK, setLogK] = useState(4)
  const snr = fromDb(snrDb)
  const data = useMemo(() => {
    const s = fromDb(snrDb)
    return {
      best: USER_COUNTS.map((k): Point => [k, sumOpportunistic(s, k).capacity]),
      all: USER_COUNTS.map((k): Point => [k, sumNoCsit(s, k)]),
    }
  }, [snrDb])
  const k = 2 ** logK
  const best = data.best[logK]?.[1] ?? 0
  const all = data.all[logK]?.[1] ?? 0
  const top = Math.max(...data.best.map((p) => p[1])) * 1.12
  return (
    <Figure
      title="Total uplink rate when every user fades on its own"
      readouts={
        <>
          <Readout
            label="Best user transmits"
            value={fix(best, 2)}
            unit="b/s/Hz"
            tone="power"
          />
          <Readout
            label="Everyone transmits"
            value={fix(all, 2)}
            unit="b/s/Hz"
            tone="rate"
          />
          <Readout
            label="FDMA"
            value={fix(ergodic(snr), 2)}
            unit="b/s/Hz"
            tone="loss"
          />
          <Readout label="No fading" value={fix(awgn(snr), 2)} unit="b/s/Hz" />
        </>
      }
      controls={
        <>
          <Slider
            label="Users $K$"
            value={logK}
            min={0}
            max={5}
            step={1}
            format={(v) => String(2 ** v)}
            onChange={setLogK}
          />
          <Slider
            label="Total mean SNR, $KP/N_0$"
            value={snrDb}
            min={-10}
            max={20}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setSnrDb}
          />
        </>
      }
    >
      <Chart
        title="Sum capacity against number of users"
        x={{
          min: 0,
          max: 5,
          label: 'Users $K$',
          discrete: true,
          ticks: [0, 1, 2, 3, 4, 5],
          format: (v) => String(2 ** v),
        }}
        y={{ min: 0, max: top, label: 'Sum rate, b/s/Hz' }}
        readX={(v) => `K = ${Math.round(2 ** v)}`}
        series={[
          {
            name: 'Best user transmits, full channel knowledge',
            tone: 'power',
            points: data.best.map(([x, y]): Point => [Math.log2(x), y]),
          },
          {
            name: 'No fading',
            tone: 'ink',
            dash: true,
            points: USER_COUNTS.map((n): Point => [Math.log2(n), awgn(snr)]),
          },
          {
            name: 'Everyone transmits, receiver knowledge only',
            tone: 'rate',
            points: data.all.map(([x, y]): Point => [Math.log2(x), y]),
          },
          {
            name: 'FDMA, receiver knowledge only',
            tone: 'loss',
            dash: true,
            points: [
              [0, ergodic(snr)],
              [5, ergodic(snr)],
            ],
          },
        ]}
        verticals={[{ at: Math.log2(k), tone: 'soft' }]}
      />
    </Figure>
  )
}

export function BestUserFigure() {
  const [k, setK] = useState(8)
  return (
    <Figure
      title="Channel energy of the best of $K$ users"
      readouts={
        <>
          <Readout
            label="Mean of the best"
            value={fix(harmonic(k), 2)}
            tone="rate"
          />
          <Readout
            label="Power gain"
            value={fix(toDb(harmonic(k)), 1)}
            unit="dB"
          />
          <Readout
            label="All users below 0.5"
            value={pct((1 - Math.exp(-0.5)) ** k, 2)}
            tone="loss"
          />
        </>
      }
      controls={
        <Slider
          label="Users $K$"
          value={k}
          min={1}
          max={64}
          step={1}
          format={(v) => String(v)}
          onChange={setK}
        />
      }
    >
      <Chart
        title="Density of the largest of K exponential energies"
        height={270}
        x={{ min: 0, max: 10, label: 'Channel energy' }}
        y={{ min: 0, max: 1, label: 'Probability density' }}
        series={[
          {
            name: 'Best user',
            tone: 'rate',
            points: curve((x) => selectionPdf(x, k), 0, 10, 201),
          },
          {
            name: 'Any one user',
            tone: 'soft',
            dash: true,
            points: curve((x) => selectionPdf(x, 1), 0, 10, 101),
          },
        ]}
        marks={[]}
        verticals={[
          { at: harmonic(k), label: 'mean of the best', labelY: 0.1 },
        ]}
      />
    </Figure>
  )
}

export function OnOffFigure() {
  const [on, setOn] = useState(0.2)
  const [k, setK] = useState(5)
  const [snrDb, setSnrDb] = useState(3)
  const r = onOff(fromDb(snrDb), k, on)
  return (
    <Figure
      title="Users whose channel is either ON or OFF"
      readouts={
        <>
          <Readout
            label="Someone is ON"
            value={pct(r.active, 1)}
            unit="of the time"
            tone="rate"
          />
          <Readout
            label="Serve whoever is ON"
            value={fix(r.best, 3)}
            unit="b/s/Hz"
            tone="power"
          />
          <Readout
            label="FDMA"
            value={fix(r.fdma, 3)}
            unit="b/s/Hz"
            tone="loss"
          />
        </>
      }
      controls={
        <>
          <Slider
            label="Each user is ON"
            value={on}
            min={0.05}
            max={0.95}
            step={0.05}
            format={(v) => `${pct(v)} of the time`}
            onChange={setOn}
          />
          <Slider
            label="Users $K$"
            value={k}
            min={1}
            max={40}
            step={1}
            format={(v) => String(v)}
            onChange={setK}
          />
          <Slider
            label="Total mean transmit SNR"
            value={snrDb}
            min={-10}
            max={20}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setSnrDb}
          />
        </>
      }
    >
      <Chart
        title="Share of time that some user is ON"
        height={270}
        x={{
          min: 1,
          max: 40,
          label: 'Users $K$',
          ticks: [1, 10, 20, 30, 40],
          discrete: true,
        }}
        y={{
          min: 0,
          max: 1,
          label: 'Degrees of freedom in use',
          format: (v) => pct(v),
        }}
        readX={(v) => `K = ${Math.round(v)}`}
        readY={(v) => pct(v, 1)}
        series={[
          {
            name: 'Serve whoever is ON, $1-(1-p)^K$',
            tone: 'power',
            points: curve((n) => 1 - (1 - on) ** n, 1, 40, 40),
          },
          {
            name: 'FDMA, $p$',
            tone: 'loss',
            dash: true,
            points: curve(() => on, 1, 40, 2),
          },
        ]}
        marks={[{ x: k, y: r.active, tone: 'power' }]}
      />
    </Figure>
  )
}

const POLICIES: ReadonlyArray<{ id: Scheduler; name: string }> = [
  { id: 'round-robin', name: 'Take turns' },
  { id: 'max-rate', name: 'Highest rate now' },
  { id: 'proportional', name: 'Proportional fair' },
]

export function SchedulerFigure() {
  const [policy, setPolicy] = useState<Scheduler>('proportional')
  const [gap, setGap] = useState(8)
  const [seed, setSeed] = useState(2)
  const means = [fromDb(12), fromDb(12 - gap)]
  const slots = 1200
  const run = useMemo(
    () => schedule([fromDb(12), fromDb(12 - gap)], slots, 40, seed, policy),
    [gap, seed, policy],
  )
  const shown = 240
  const from = 600
  const tones: ReadonlyArray<Tone> = ['rate', 'peer']
  const top = Math.max(1, ...run.rates) * 1.05
  return (
    <Figure
      title="Who gets the next slot"
      readouts={
        <>
          <Readout
            label="Sum rate"
            value={fix(sum(run.rates), 2)}
            unit="b/s/Hz"
          />
          <Readout
            label="Slots for user 1"
            value={pct(run.airtime[0] ?? 0)}
            tone="rate"
          />
          <Readout
            label="Slots for user 2"
            value={pct(run.airtime[1] ?? 0)}
            tone="peer"
          />
        </>
      }
      controls={
        <>
          <Segmented
            label="Scheduler"
            value={policy}
            onChange={setPolicy}
            options={POLICIES}
          />
          <Slider
            label="User 2 is weaker on average by"
            value={gap}
            min={0}
            max={18}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setGap}
          />
          <div className="self-end">
            <Button
              onClick={() => {
                setSeed(seed + 1)
              }}
            >
              New channels
            </Button>
          </div>
        </>
      }
      note="Simulation of 1200 slots at constant power, one user per slot. The chart shows 240 of them and the strip marks who was served."
    >
      <Chart
        title="SNR of two fading users over time and the user served"
        x={{ min: 0, max: shown - 1, label: 'Slot', discrete: true }}
        y={{ min: -20, max: 25, label: 'SNR, dB' }}
        readX={(v) => `slot ${Math.round(v)}`}
        readY={(v) => `${fix(v, 1)} dB`}
        series={means.map((_, u) => ({
          name: `User ${u + 1}`,
          tone: tones[u] ?? 'rate',
          dash: u === 1,
          points: Array.from(
            { length: shown },
            (_, n): Point => [
              n,
              Math.max(-24, toDb((run.snr[u]?.[from + n] ?? 0) + 1e-9)),
            ],
          ),
        }))}
        over={(s) =>
          Array.from({ length: shown }, (_, n) => (
            <rect
              key={n}
              x={Math.max(s.left, s.x(n - 0.5))}
              width={
                Math.min(s.right, s.x(n + 0.5) + 0.4) -
                Math.max(s.left, s.x(n - 0.5))
              }
              y={s.bottom - 11}
              height={11}
              fill={run.chosen[from + n] === 0 ? 'var(--rate)' : 'var(--peer)'}
            />
          ))
        }
      />
      <div className="mt-5">
        <p className="mb-2 text-[0.92rem] text-soft">
          Average rate over the run, b/s/Hz
        </p>
        <Bars
          max={top}
          labelWidth="4.5rem"
          rows={run.rates.map((r, u) => ({
            label: `User ${u + 1}`,
            segments: [{ value: r, tone: tones[u] ?? 'rate' }],
            value: fix(r, 2),
          }))}
        />
      </div>
    </Figure>
  )
}
