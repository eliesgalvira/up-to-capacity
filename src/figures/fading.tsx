import { useMemo, useState } from 'react'
import { Chart } from '@/components/Chart.tsx'
import { Button, Segmented, Slider } from '@/components/controls.tsx'
import { Figure, Readout } from '@/components/Figure.tsx'
import { curve, type Point } from '@/components/scale.ts'
import { SvgText } from '@/components/SvgText.tsx'
import {
  bestGoodput,
  fadingTrace,
  gammaCdf,
  gammaInv,
  gammaPdf,
  outage,
  outageCapacity,
  pathGain,
  selectionCdf,
  selectionPdf,
  harmonic,
  zeroOutage,
  type Path,
} from '@/domain/fading.ts'
import { awgn } from '@/domain/gaussian.ts'
import { fromDb, sum, toDb } from '@/domain/math.ts'
import { makeRng } from '@/domain/rng.ts'
import { useWidth } from '@/lib/use-width.ts'
import { fix, pct, prob } from '@/lib/format.ts'

const PATHS: ReadonlyArray<Path> = [
  { delay: 0, amplitude: 0.62, phase: 0.4 },
  { delay: 0.35, amplitude: 0.5, phase: 2.2 },
  { delay: 0.6, amplitude: 0.45, phase: 4.9 },
  { delay: 1, amplitude: 0.4, phase: 1.1 },
]

export function MultipathFigure() {
  const [spread, setSpread] = useState(1)
  const [band, setBand] = useState(5)
  const paths = PATHS.map((p) => ({ ...p, delay: p.delay * spread }))
  const gainDb = (f: number) => Math.max(-38, toDb(pathGain(paths, f) + 1e-9))
  const bc = 1 / spread
  const flat = band < bc
  return (
    <Figure
      title="Four echoes of one signal"
      readouts={
        <>
          <Readout
            label="Coherence bandwidth, $1/T_d$"
            value={bc >= 1 ? fix(bc, 2) : fix(bc * 1000, 0)}
            unit={bc >= 1 ? 'MHz' : 'kHz'}
          />
          <Readout label="Signal bandwidth" value={fix(band, 1)} unit="MHz" />
          <Readout
            label="This signal sees"
            value={flat ? 'flat fading' : 'selective fading'}
            tone={flat ? 'rate' : 'loss'}
          />
        </>
      }
      controls={
        <>
          <Slider
            label="Delay spread $T_d$"
            value={spread}
            min={0.02}
            max={3}
            step={0.02}
            format={(v) => `${fix(v)} µs`}
            onChange={setSpread}
          />
          <Slider
            label="Signal bandwidth"
            value={band}
            min={0.1}
            max={10}
            step={0.1}
            format={(v) => `${fix(v, 1)} MHz`}
            onChange={setBand}
          />
        </>
      }
    >
      <Chart
        title="Channel gain across frequency"
        x={{ min: -5, max: 5, label: 'Frequency offset, MHz' }}
        y={{ min: -35, max: 10, label: 'Gain $|H(f)|^2$, dB' }}
        readX={(v) => `${fix(v, 2)} MHz`}
        readY={(v) => `${fix(v, 1)} dB`}
        series={[
          {
            name: 'Gain',
            tone: 'rate',
            points: curve(gainDb, -5, 5, 401),
          },
        ]}
        under={(s) => (
          <rect
            x={s.x(-band / 2)}
            width={s.x(band / 2) - s.x(-band / 2)}
            y={s.top}
            height={s.bottom - s.top}
            fill="var(--tint)"
          />
        )}
      />
      <p className="mt-2 flex items-center gap-2 text-[0.9rem]">
        <span className="size-3 rounded-sm bg-tint outline outline-line-strong" />{' '}
        band used by the signal
      </p>
    </Figure>
  )
}

export function TraceFigure() {
  const [speed, setSpeed] = useState(30)
  const [carrier, setCarrier] = useState(2)
  const [snrDb, setSnrDb] = useState(10)
  const [seed, setSeed] = useState(3)
  const doppler = ((speed / 3.6) * carrier * 1e9) / 3e8
  const cycles = doppler * 0.2
  const snr = fromDb(snrDb)
  const trace = useMemo(
    () => fadingTrace(801, cycles * (801 / 800), seed),
    [cycles, seed],
  )
  const points = trace.map(
    (e, i): Point => [i / 4, Math.max(-38, snrDb + toDb(e + 1e-9))],
  )
  const below = trace.filter((e) => e * snr < 1).length / trace.length
  return (
    <Figure
      title="Received SNR while the phone moves"
      readouts={
        <>
          <Readout label="Doppler shift" value={fix(doppler, 0)} unit="Hz" />
          <Readout
            label="Coherence time, $1/f_D$"
            value={fix(1000 / doppler, 1)}
            unit="ms"
          />
          <Readout
            label="Below 0 dB in this window"
            value={pct(below, 1)}
            tone="loss"
          />
          <Readout
            label="Long-run share, $1-e^{-1/\gamma}$"
            value={pct(1 - Math.exp(-1 / snr), 1)}
          />
        </>
      }
      controls={
        <>
          <Slider
            label="Speed"
            value={speed}
            min={3}
            max={120}
            step={1}
            format={(v) => `${v} km/h`}
            onChange={setSpeed}
          />
          <Slider
            label="Carrier frequency"
            value={carrier}
            min={0.7}
            max={6}
            step={0.1}
            format={(v) => `${fix(v, 1)} GHz`}
            onChange={setCarrier}
          />
          <Slider
            label="Mean SNR $\gamma$"
            value={snrDb}
            min={0}
            max={30}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setSnrDb}
          />
          <div className="self-end">
            <Button
              onClick={() => {
                setSeed(seed + 1)
              }}
            >
              Take another route
            </Button>
          </div>
        </>
      }
    >
      <Chart
        title="Received SNR over 200 milliseconds"
        x={{ min: 0, max: 200, label: 'Time, ms' }}
        y={{ min: -30, max: 40, label: 'Received SNR, dB' }}
        readX={(v) => `${fix(v, 0)} ms`}
        readY={(v) => `${fix(v, 1)} dB`}
        series={[{ name: 'Received SNR', tone: 'rate', points }]}
        under={(s) => (
          <rect
            x={s.left}
            width={s.right - s.left}
            y={s.y(0)}
            height={s.bottom - s.y(0)}
            fill="var(--loss-wash)"
          />
        )}
        horizontals={[{ at: snrDb, label: 'mean', tone: 'soft' }]}
        over={(s) => (
          <SvgText
            className="label"
            x={s.right - 4}
            y={s.bottom - 10}
            textAnchor="end"
          >
            deep fade
          </SvgText>
        )}
      />
    </Figure>
  )
}

export function RegimeFigure() {
  const [speed, setSpeed] = useState(50)
  const [spread, setSpread] = useState(1)
  const [band, setBand] = useState(0.5)
  const [duration, setDuration] = useState(1)
  const doppler = ((speed / 3.6) * 2e9) / 3e8
  const tc = 1000 / doppler
  const bc = 1 / spread
  const inTime = duration / tc
  const inBand = band / bc
  const { ref, width } = useWidth()
  const h = 240
  // The whole codeword stays in view, with some room around it.
  const columns = Math.max(2.5, inTime * 1.12)
  const rows = Math.max(2.5, inBand * 1.12)
  const cw = (width - 2) / columns
  const ch = (h - 30) / rows
  const tall = Math.max(4, inBand * ch - 1)
  const gap = Math.min(2, cw / 5, ch / 5)
  const cells = Array.from({ length: Math.ceil(columns) }, (_, i) =>
    Array.from({ length: Math.ceil(rows) }, (_, j) => ({
      i,
      j,
      e: makeRng(5 + 977 * i + j).exponential(),
    })),
  ).flat()
  const slow = inTime < 1
  const flat = inBand < 1
  return (
    <Figure
      title="Where a codeword sits among the fading blocks"
      readouts={
        <>
          <Readout
            label="Coherence time"
            value={fix(tc, 1)}
            unit="ms at 2 GHz"
          />
          <Readout label="Coherence bandwidth" value={fix(bc, 2)} unit="MHz" />
          <Readout
            label="Regime"
            value={`${slow ? 'slow' : 'fast'}, ${flat ? 'flat' : 'selective'}`}
          />
          <Readout
            label="Independent fades per codeword"
            value={
              slow && flat
                ? '1'
                : `about ${Math.ceil(inTime) * Math.ceil(inBand)}`
            }
          />
        </>
      }
      controls={
        <>
          <Slider
            label="Codeword duration"
            value={duration}
            min={0.5}
            max={60}
            step={0.5}
            format={(v) => `${fix(v, 1)} ms`}
            onChange={setDuration}
          />
          <Slider
            label="Codeword bandwidth"
            value={band}
            min={0.1}
            max={10}
            step={0.1}
            format={(v) => `${fix(v, 1)} MHz`}
            onChange={setBand}
          />
          <Slider
            label="Speed"
            value={speed}
            min={3}
            max={200}
            step={1}
            format={(v) => `${v} km/h`}
            onChange={setSpeed}
          />
          <Slider
            label="Delay spread"
            value={spread}
            min={0.1}
            max={3}
            step={0.1}
            format={(v) => `${fix(v, 1)} µs`}
            onChange={setSpread}
          />
        </>
      }
    >
      <div ref={ref}>
        <svg
          role="img"
          aria-label="Codeword drawn over a grid of independently fading blocks"
          width={width}
          height={h}
          className="chart block max-w-full"
        >
          <defs>
            <clipPath id="regime-clip">
              <rect x={0} y={0} width={width} height={h - 28} />
            </clipPath>
          </defs>
          <g clipPath="url(#regime-clip)">
            {cells.map((c) => (
              <rect
                key={`${c.i}-${c.j}`}
                x={c.i * cw + gap / 2}
                y={h - 30 - (c.j + 1) * ch + gap / 2}
                width={cw - gap}
                height={ch - gap}
                fill={c.e < 0.35 ? 'var(--loss)' : 'var(--rate)'}
                opacity={c.e < 0.35 ? 0.65 : Math.min(0.75, 0.12 + 0.22 * c.e)}
              />
            ))}
            <rect
              x={2}
              y={h - 31 - tall}
              width={Math.max(4, inTime * cw)}
              height={tall}
              fill="none"
              stroke="var(--ink)"
              strokeWidth="3"
            />
          </g>
          <SvgText x={0} y={h - 8}>
            time →
          </SvgText>
        </svg>
      </div>
      <p className="mt-2 flex flex-wrap gap-x-5 text-[0.9rem]">
        <span className="flex items-center gap-2">
          <span className="size-3 border-2 border-ink" /> codeword
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 bg-loss opacity-65" /> block in a deep fade
        </span>
        <span>Each tile is one coherence time by one coherence bandwidth.</span>
      </p>
    </Figure>
  )
}

export function OutageCapacityFigure() {
  const [epsExp, setEpsExp] = useState(-2)
  const [snrDb, setSnrDb] = useState(10)
  const eps = 10 ** epsExp
  const snr = fromDb(snrDb)
  const c = outageCapacity(eps, snr)
  const best = bestGoodput(snr)
  return (
    <Figure
      title="Rate that survives slow Rayleigh fading"
      readouts={
        <>
          <Readout
            label="Outage capacity $C_\varepsilon$"
            value={fix(c, 3)}
            unit="b/s/Hz"
            tone="rate"
          />
          <Readout
            label="Same SNR without fading"
            value={fix(awgn(snr), 3)}
            unit="b/s/Hz"
          />
          <Readout label="Share kept" value={pct(c / awgn(snr), 1)} />
          <Readout
            label="Best with retransmission"
            value={`${fix(best.goodput)} at ${pct(outage(best.rate, snr))} loss`}
          />
        </>
      }
      controls={
        <>
          <Slider
            label="Mean SNR $\gamma$"
            value={snrDb}
            min={-10}
            max={40}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setSnrDb}
          />
          <Slider
            label="Outage you accept $\varepsilon$"
            value={epsExp}
            min={-4}
            max={-0.5}
            step={0.1}
            format={(v) => prob(10 ** v)}
            onChange={setEpsExp}
          />
        </>
      }
    >
      <Chart
        title="Share of the no-fading capacity kept at a given outage"
        x={{ min: -10, max: 40, label: 'Mean SNR, dB' }}
        y={{
          min: 0,
          max: 1,
          label: 'Share of the capacity without fading',
          format: (v) => pct(v),
        }}
        readX={(v) => `${fix(v, 0)} dB`}
        readY={(v) => pct(v, 1)}
        series={[
          {
            name: 'Outage capacity',
            tone: 'rate',
            points: curve(
              (x) => outageCapacity(eps, fromDb(x)) / awgn(fromDb(x)),
              -10,
              40,
              61,
            ),
          },
        ]}
        marks={[{ x: snrDb, y: c / awgn(snr), tone: 'rate' }]}
      />
    </Figure>
  )
}

/** Energy that counts as weak: the shaded area and its readout. */
const WEAK = 0.5

export function BranchDensityFigure() {
  const [k, setK] = useState(2)
  const [mode, setMode] = useState<'mrc' | 'selection'>('mrc')
  const pdf = mode === 'mrc' ? gammaPdf : selectionPdf
  const cdf = mode === 'mrc' ? gammaCdf : selectionCdf
  const mean = mode === 'mrc' ? k : harmonic(k)
  const area = curve((x) => pdf(x, k), 0, WEAK, 40)
  return (
    <Figure
      title="Energy after combining $K$ Rayleigh branches"
      readouts={
        <>
          <Readout
            label={`Chance of energy below ${WEAK}`}
            value={prob(cdf(WEAK, k))}
            tone="loss"
          />
          <Readout label="Mean energy" value={fix(mean, 2)} tone="rate" />
          <Readout label="Mean gain" value={fix(toDb(mean), 1)} unit="dB" />
        </>
      }
      controls={
        <>
          <Segmented
            label="Receiver"
            value={mode}
            onChange={setMode}
            options={[
              { id: 'mrc', name: 'Combine all (MRC)' },
              { id: 'selection', name: 'Pick the best' },
            ]}
          />
          <Slider
            label="Branches $K$"
            value={k}
            min={1}
            max={8}
            step={1}
            format={(v) => String(v)}
            onChange={setK}
          />
        </>
      }
    >
      <Chart
        title="Density of the combined channel energy"
        x={{ min: 0, max: 12, label: 'Channel energy after combining' }}
        y={{ min: 0, max: 1, label: 'Probability density' }}
        series={[
          {
            name: `$K = ${k}$`,
            tone: 'rate',
            points: curve((x) => pdf(x, k), 0, 12, 241),
          },
          {
            name: 'One branch',
            tone: 'soft',
            dash: true,
            thin: true,
            points: curve((x) => gammaPdf(x, 1), 0, 12, 121),
          },
        ]}
        under={(s) => (
          <path
            d={`M${s.x(0)} ${s.bottom}${area
              .map(([x, y]) => `L${s.x(x)} ${s.y(y)}`)
              .join('')}L${s.x(WEAK)} ${s.bottom}Z`}
            fill="var(--loss)"
            opacity="0.45"
          />
        )}
      />
    </Figure>
  )
}

export function DiversityFigure() {
  const [k, setK] = useState(2)
  const [rate, setRate] = useState(1)
  const [snrDb, setSnrDb] = useState(15)
  const snr = fromDb(snrDb)
  const need = (s: number) => (2 ** rate - 1) / s
  const siso = gammaCdf(need(snr), 1)
  const mrc = gammaCdf(need(snr), k)
  const sel = selectionCdf(need(snr), k)
  const tx = gammaCdf(k * need(snr), k)
  const line = (f: (s: number) => number) =>
    curve((x) => f(fromDb(x)), -5, 35, 121)
  return (
    <Figure
      title="Outage against SNR with $K$ antennas on one side"
      readouts={
        <>
          <Readout label="One antenna" value={prob(siso)} tone="ink" />
          <Readout label="Receive, MRC" value={prob(mrc)} tone="rate" />
          <Readout
            label="Receive, pick the best"
            value={prob(sel)}
            tone="peer"
          />
          <Readout
            label="Transmit, no channel knowledge"
            value={prob(tx)}
            tone="power"
          />
        </>
      }
      controls={
        <>
          <Slider
            label="Antennas $K$"
            value={k}
            min={2}
            max={8}
            step={1}
            format={(v) => String(v)}
            onChange={setK}
          />
          <Slider
            label="Rate $R$"
            value={rate}
            min={0.2}
            max={6}
            step={0.1}
            format={(v) => `${fix(v, 1)} b/s/Hz`}
            onChange={setRate}
          />
          <Slider
            label="Mean SNR per antenna"
            value={snrDb}
            min={-5}
            max={35}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setSnrDb}
          />
        </>
      }
      note={
        k === 2
          ? 'The transmit curve is the Alamouti code, which has rate 1 with two antennas.'
          : 'The transmit curve assumes an orthogonal code of rate 1. With complex symbols that exists only for two antennas, so for more antennas read it as a bound.'
      }
    >
      <Chart
        title="Outage probability against SNR"
        height={350}
        x={{ min: -5, max: 35, label: 'Mean SNR, dB' }}
        y={{ min: 1e-6, max: 1, log: true, label: 'Outage probability' }}
        readX={(v) => `${fix(v, 1)} dB`}
        readY={prob}
        series={[
          {
            name: 'One antenna',
            tone: 'ink',
            points: line((s) => gammaCdf(need(s), 1)),
          },
          {
            name: 'Receive, MRC',
            tone: 'rate',
            points: line((s) => gammaCdf(need(s), k)),
          },
          {
            name: 'Receive, pick the best',
            tone: 'peer',
            dash: true,
            points: line((s) => selectionCdf(need(s), k)),
          },
          {
            name: 'Transmit, no channel knowledge',
            tone: 'power',
            dash: true,
            points: line((s) => gammaCdf(k * need(s), k)),
          },
        ]}
        verticals={[{ at: snrDb, tone: 'soft' }]}
      />
    </Figure>
  )
}

export function InversionFigure() {
  const [k, setK] = useState(2)
  const [snrDb, setSnrDb] = useState(10)
  const snr = fromDb(snrDb)
  const inv = zeroOutage(snr, k)
  const eps = outageCapacity(0.01, snr, k)
  const ref = awgn(k * snr)
  return (
    <Figure
      title="Constant received power through channel inversion"
      readouts={
        <>
          <Readout
            label="Inversion, zero outage"
            value={fix(inv, 2)}
            unit="b/s/Hz"
            tone="power"
          />
          <Readout
            label="Constant power, 1% outage"
            value={fix(eps, 2)}
            unit="b/s/Hz"
            tone="rate"
          />
          <Readout
            label="No fading, $K$ antennas"
            value={fix(ref, 2)}
            unit="b/s/Hz"
          />
        </>
      }
      controls={
        <>
          <Slider
            label="Receive antennas $K$"
            value={k}
            min={1}
            max={16}
            step={1}
            format={(v) => String(v)}
            onChange={setK}
          />
          <Slider
            label="Mean SNR per antenna"
            value={snrDb}
            min={-10}
            max={30}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setSnrDb}
          />
        </>
      }
    >
      <Chart
        title="Rates against the number of antennas"
        x={{
          min: 1,
          max: 16,
          label: 'Receive antennas $K$',
          discrete: true,
          ticks: [1, 4, 8, 12, 16],
        }}
        y={{ min: 0, max: awgn(16 * snr) * 1.05, label: 'b/s/Hz' }}
        readX={(v) => `K = ${Math.round(v)}`}
        series={[
          {
            name: 'No fading',
            tone: 'ink',
            dash: true,
            points: curve((n) => awgn(n * snr), 1, 16, 16),
          },
          {
            name: 'Inversion, zero outage',
            tone: 'power',
            points: curve((n) => zeroOutage(snr, n), 1, 16, 16),
          },
          {
            name: 'Constant power, 1% outage',
            tone: 'rate',
            points: curve((n) => outageCapacity(0.01, snr, n), 1, 16, 16),
          },
        ]}
        verticals={[{ at: k, tone: 'soft' }]}
      />
    </Figure>
  )
}

export function HardeningFigure() {
  const [logK, setLogK] = useState(3)
  const [seed, setSeed] = useState(1)
  const k = 2 ** logK
  const { ref, width } = useWidth()
  const h = 190
  const rng = makeRng(seed * 131 + k)
  const slots = Array.from({ length: 60 }, () => {
    let energy = 0
    let re = 0
    let im = 0
    for (let i = 0; i < k; i += 1) {
      const [a, b, c, d] = [
        rng.normal(),
        rng.normal(),
        rng.normal(),
        rng.normal(),
      ]
      energy += (a * a + b * b) / 2
      re += (a * c + b * d) / 2
      im += (a * d - b * c) / 2
    }
    return { gain: energy / k, leak: (re * re + im * im) / (k * k) }
  })
  const w = width / 60
  const y = (v: number) => h - 20 - Math.min(v, 3.2) * ((h - 34) / 3.2)
  return (
    <Figure
      title="Sixty channel draws with a large receive array"
      readouts={
        <>
          <Readout
            label="Spread of the gain, $1/\sqrt{K}$"
            value={pct(1 / Math.sqrt(k), 1)}
            tone="rate"
          />
          <Readout
            label="Mean leak from another user"
            value={fix(toDb(sum(slots.map((s) => s.leak)) / 60), 1)}
            unit="dB"
            tone="loss"
          />
          <Readout
            label="Energy for 1% outage"
            value={pct(gammaInv(0.01, k) / k, 0)}
            unit="of the mean"
          />
        </>
      }
      controls={
        <>
          <Slider
            label="Receive antennas $K$"
            value={logK}
            min={0}
            max={9}
            step={1}
            format={(v) => String(2 ** v)}
            onChange={setLogK}
          />
          <div className="self-end">
            <Button
              onClick={() => {
                setSeed(seed + 1)
              }}
            >
              Draw again
            </Button>
          </div>
        </>
      }
    >
      <div ref={ref}>
        <svg
          role="img"
          aria-label="Channel gain and leakage in sixty random draws"
          width={width}
          height={h}
          className="chart block max-w-full"
        >
          {slots.map((s, i) => (
            <g key={i}>
              <rect
                x={i * w}
                width={Math.max(1, w - 2)}
                y={y(s.gain)}
                height={h - 20 - y(s.gain)}
                fill="var(--rate)"
              />
              <rect
                x={i * w}
                width={Math.max(1, w - 2)}
                y={y(s.leak)}
                height={h - 20 - y(s.leak)}
                fill="var(--loss)"
              />
            </g>
          ))}
          <line
            x1={0}
            x2={width}
            y1={y(1)}
            y2={y(1)}
            stroke="var(--ink)"
            strokeDasharray="3 4"
          />
          <SvgText className="label" x={width} y={h - 4} textAnchor="end">
            draws
          </SvgText>
        </svg>
      </div>
      <p className="mt-2 flex flex-wrap gap-x-5 text-[0.9rem]">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-rate" /> own gain per antenna
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-loss" /> leak from a second user
        </span>
        <span>dashed line: mean gain of 1</span>
      </p>
    </Figure>
  )
}
