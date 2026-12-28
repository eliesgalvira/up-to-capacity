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
import { useLocale } from '@/lib/locale-context.ts'
import { useWidth } from '@/lib/use-width.ts'
import { fix, pct } from '@/lib/format.ts'

export function InterleaverFigure() {
  const { t } = useLocale()
  const [mode, setMode] = useState<'plain' | 'interleaved'>('plain')
  const [start, setStart] = useState(5)
  const words = 6
  const size = 5
  const burst = 5
  const wordAt = (slot: number) =>
    mode === 'plain' ? Math.floor(slot / size) : slot % words
  const lost = Array.from(
    { length: words },
    (_, w) =>
      Array.from({ length: words * size }, (_, slot) => slot).filter(
        (slot) => slot >= start && slot < start + burst && wordAt(slot) === w,
      ).length,
  )
  const dead = lost.filter((n) => n > 1).length
  const { ref, width } = useWidth()
  const cell = width / (words * size)
  return (
    <Figure
      title={t(
        'Entrelazado a través de un desvanecimiento',
        'Interleaving across a fade',
      )}
      readouts={
        <>
          <Readout
            label={t('Peor pérdida', 'Worst loss')}
            value={`${Math.max(...lost)}/5`}
            tone="loss"
          />
          <Readout
            label={t('Palabras fallidas', 'Failed codewords')}
            value={`${dead}/6`}
          />
        </>
      }
      controls={
        <>
          <Segmented
            label={t('Orden', 'Order')}
            value={mode}
            onChange={setMode}
            options={[
              { id: 'plain', name: t('Secuencial', 'Sequential') },
              { id: 'interleaved', name: t('Entrelazado', 'Interleaved') },
            ]}
          />
          <Slider
            label={t(
              'Símbolo de inicio del desvanecimiento',
              'Fade start symbol',
            )}
            value={start}
            min={0}
            max={words * size - burst}
            step={1}
            format={(v) => String(v + 1)}
            onChange={setStart}
          />
        </>
      }
      note={t(
        'Supone que cada palabra código de 5 símbolos corrige hasta 1 símbolo borrado.',
        'Assumes each 5-symbol codeword can correct up to 1 erased symbol.',
      )}
    >
      <div ref={ref}>
        <svg
          role="img"
          aria-label={t(
            'Símbolos en orden de envío, etiquetados por palabra código',
            'Symbols in sending order, labelled by codeword',
          )}
          width={width}
          height={92}
          className="chart block max-w-full"
        >
          {Array.from({ length: words * size }, (_, i) => {
            const bad = i >= start && i < start + burst
            return (
              <g key={i}>
                <rect
                  x={i * cell + 1}
                  y={24}
                  width={cell - 2}
                  height={40}
                  rx={2}
                  fill={bad ? 'var(--loss)' : 'var(--rate-wash)'}
                />
                <text
                  x={(i + 0.5) * cell}
                  y={49}
                  textAnchor="middle"
                  style={{
                    fill: bad ? 'var(--sheet)' : 'var(--ink)',
                    fontSize: cell < 14 ? 9 : 13,
                  }}
                >
                  {'ABCDEF'[wordAt(i)]}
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
            {t('desvanec.', 'deep fade')}
          </text>
          <text x={0} y={84}>
            {t('tiempo →', 'time →')}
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
  const { t } = useLocale()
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
      title={t(
        'Promediado sobre $L$ desvanecimientos',
        'Averaging over $L$ fades',
      )}
      readouts={
        <>
          <Readout
            label={t('Fracción en corte', 'Outage fraction')}
            value={out === 0 ? '< 0.03%' : pct(out, 1)}
            tone="loss"
          />
          <Readout
            label={t('Tasa objetivo $R$', 'Target rate $R$')}
            value={fix(rate, 2)}
            unit="b/s/Hz"
          />
          <Readout
            label={t('Capacidad ergódica', 'Ergodic capacity')}
            value={fix(mean, 2)}
            unit="b/s/Hz"
            tone="rate"
          />
        </>
      }
      controls={
        <>
          <Slider
            label={t(
              'Desvanecimientos por palabra $L$',
              'Fades per codeword $L$',
            )}
            value={logL}
            min={0}
            max={8}
            step={1}
            format={(v) => String(2 ** v)}
            onChange={setLogL}
          />
          <Slider
            label={t(
              'Tasa ($R/C_{\\text{erg}}$)',
              'Rate ($R/C_{\\text{erg}}$)',
            )}
            value={share}
            min={0.2}
            max={1.4}
            step={0.01}
            format={(v) => pct(v)}
            onChange={setShare}
          />
          <Slider
            label={t('SNR media', 'Mean SNR')}
            value={snrDb}
            min={-10}
            max={30}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setSnrDb}
          />
        </>
      }
      note={t(
        '4000 palabras código Rayleigh simuladas.',
        '4000 simulated Rayleigh codewords.',
      )}
    >
      <Chart
        title={t(
          'Histograma de la tasa media ofrecida a una palabra código',
          'Histogram of the average rate offered to a codeword',
        )}
        x={{
          min: 0,
          max: top,
          label: t(
            'Media de $log_2(1+γ|h|^2)$, b/s/Hz',
            'Average of $log_2(1+γ|h|^2)$, b/s/Hz',
          ),
        }}
        y={{
          min: 0,
          max: peak,
          label: t('Fracción de palabras', 'Fraction of codewords'),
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
          { at: rate, label: t('tasa $R$', 'rate sent'), labelY: 0 },
          { at: mean, label: '$C_{erg}$', tone: 'soft', labelY: 0.12 },
        ]}
      />
    </Figure>
  )
}

export function ErgodicFigure() {
  const { t } = useLocale()
  const [k, setK] = useState(1)
  const [snrDb, setSnrDb] = useState(15)
  const snr = fromDb(snrDb)
  const c = ergodic(snr, k)
  const ref = awgn(k * snr)
  const lossDb = toDb((k * snr) / (2 ** c - 1))
  return (
    <Figure
      title={t('Capacidad ergódica en Rayleigh', 'Rayleigh ergodic capacity')}
      readouts={
        <>
          <Readout
            label={t('Capacidad ergódica', 'Ergodic capacity')}
            value={fix(c, 3)}
            unit="b/s/Hz"
            tone="rate"
          />
          <Readout label="AWGN" value={fix(ref, 3)} unit="b/s/Hz" />
          <Readout
            label={t('Pérdida de tasa', 'Rate loss')}
            value={fix(ref - c, 3)}
            unit="b/s/Hz"
            tone="loss"
          />
          <Readout
            label={t('Penalización de SNR', 'SNR penalty')}
            value={fix(lossDb, 2)}
            unit="dB"
          />
        </>
      }
      controls={
        <>
          <Slider
            label={t('Antenas receptoras $K$', 'Receive antennas $K$')}
            value={k}
            min={1}
            max={8}
            step={1}
            format={(v) => String(v)}
            onChange={setK}
          />
          <Slider
            label={t('SNR media por antena', 'Mean SNR per antenna')}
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
        title={t(
          'Capacidad ergódica frente a la SNR',
          'Ergodic capacity against SNR',
        )}
        x={{
          min: -15,
          max: 30,
          label: t('SNR media por antena, dB', 'Mean SNR per antenna, dB'),
        }}
        y={{ min: 0, max: Math.ceil(awgn(k * 1000)), label: 'b/s/Hz' }}
        readX={(v) => `${fix(v, 1)} dB`}
        series={[
          {
            name:
              k === 1
                ? 'AWGN'
                : t(`AWGN (${k} antenas)`, `AWGN (${k} antennas)`),
            tone: 'ink',
            dash: true,
            points: curve((x) => awgn(k * fromDb(x)), -15, 30, 46),
          },
          {
            name: t('Capacidad ergódica', 'Ergodic capacity'),
            tone: 'rate',
            points: curve((x) => ergodic(fromDb(x), k), -15, 30, 46),
          },
          ...(k === 1
            ? []
            : [
                {
                  name:
                    k === 2
                      ? t('AWGN (1 antena)', 'AWGN (1 antenna)')
                      : t(
                          `AWGN (${k - 1} antenas)`,
                          `AWGN (${k - 1} antennas)`,
                        ),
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
  const { t } = useLocale()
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
    { label: t('Potencia igual', 'Equal power'), good: snr, weak: snr },
    {
      label: t('Inversión', 'Inversion'),
      good: snr / inverseMean,
      weak: snr / inverseMean / d,
    },
    {
      label: t('Llenado de agua', 'Water-filling'),
      good: policies.powers[0] ?? 0,
      weak: policies.powers[1] ?? 0,
    },
  ]
  const powerTop = Math.max(...powerRows.flatMap((r) => [r.good, r.weak]))
  return (
    <Figure
      title={t(
        'Políticas de potencia en un canal de dos estados',
        'Power policies on a two-state channel',
      )}
      readouts={
        <>
          <Readout
            label={t('AWGN (misma ganancia media)', 'AWGN (same mean gain)')}
            value={fix(policies.awgn, 3)}
            unit="b/s/Hz"
          />
          <Readout
            label={t(
              'Estado malo (llenado de agua)',
              'Poor state (water-filling)',
            )}
            value={
              (policies.powers[1] ?? 0) > 0
                ? t('Activo', 'Active')
                : t('En silencio', 'Silent')
            }
          />
          <Readout
            label={t('Ganancia por CSIT', 'CSIT gain')}
            value={`+${pct(policies.waterfilling / policies.noCsit - 1, 1)}`}
          />
        </>
      }
      controls={
        <>
          <Slider
            label={t('Probabilidad de estado malo', 'Poor-state probability')}
            value={bad}
            min={0.05}
            max={0.9}
            step={0.01}
            format={(v) => pct(v)}
            onChange={setBad}
          />
          <Slider
            label={t('Ganancia del estado malo', 'Poor-state gain')}
            value={d}
            min={0.01}
            max={1}
            step={0.01}
            format={(v) => fix(v)}
            onChange={setD}
          />
          <Slider
            label={t('SNR media transmitida', 'Mean transmit SNR')}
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
      <p className="mb-2 text-[0.92rem] text-soft">
        {t('Tasa, b/s/Hz', 'Rate, b/s/Hz')}
      </p>
      <Bars
        max={top}
        labelWidth={t('8.5rem', '7.5rem')}
        rows={[
          {
            label: t('Potencia igual', 'Equal power'),
            segments: [{ value: policies.noCsit, tone: 'rate' }],
            value: fix(policies.noCsit, 3),
          },
          {
            label: t('Inversión', 'Inversion'),
            segments: [{ value: policies.inversion, tone: 'rate' }],
            value: fix(policies.inversion, 3),
          },
          {
            label: t('Llenado de agua', 'Water-filling'),
            segments: [{ value: policies.waterfilling, tone: 'rate' }],
            value: fix(policies.waterfilling, 3),
          },
        ]}
      />
      <p className="mt-6 mb-2 text-[0.92rem] text-soft">
        {t(
          'SNR transmitida en cada estado',
          'Transmit SNR while in each state',
        )}
      </p>
      <Bars
        max={powerTop}
        labelWidth={t('8.5rem', '7.5rem')}
        rows={powerRows.flatMap((r) => [
          {
            label: `${r.label}, ${t('bueno', 'good')}`,
            segments: [{ value: r.good, tone: 'power' as const }],
            value: fix(r.good, 2),
          },
          {
            label: `${r.label}, ${t('malo', 'poor')}`,
            segments: [{ value: r.weak, tone: 'power' as const, faint: true }],
            value: fix(r.weak, 2),
          },
        ])}
      />
    </Figure>
  )
}

export function TimeWaterFigure() {
  const { t } = useLocale()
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
      title={t(
        'Llenado de agua temporal frente a AWGN',
        'Time water-filling vs. AWGN',
      )}
      readouts={
        <>
          <Readout
            label={t('Llenado de agua', 'Water-filling')}
            value={fix(water.capacity, 3)}
            unit="b/s/Hz"
            tone="power"
          />
          <Readout
            label={t('Potencia constante', 'Constant power')}
            value={fix(equal, 3)}
            unit="b/s/Hz"
            tone="rate"
          />
          <Readout label="AWGN" value={fix(awgn(snr), 3)} unit="b/s/Hz" />
          <Readout
            label={t('Fracción en silencio', 'Silent fraction')}
            value={pct(water.silent)}
          />
        </>
      }
      controls={
        <Slider
          label={t('SNR media', 'Mean SNR')}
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
        title={t(
          'Capacidad con y sin conocimiento del canal, relativa a AWGN',
          'Capacity with and without channel knowledge, relative to AWGN',
        )}
        x={{ min: -20, max: 20, label: t('SNR media, dB', 'Mean SNR, dB') }}
        y={{
          min: 0,
          max: 4,
          label: t('Relación con AWGN', 'Ratio to AWGN capacity'),
          format: (v) => `×${v}`,
        }}
        readX={(v) => `${fix(v, 1)} dB`}
        readY={(v) => `×${fix(v)}`}
        series={[
          {
            name: t('Llenado de agua (CSIT)', 'Water-filling (CSIT)'),
            tone: 'power',
            points: curves.water,
          },
          {
            name: t('Potencia constante', 'Constant power'),
            tone: 'rate',
            dash: true,
            points: curves.equal,
          },
        ]}
        horizontals={[{ at: 1, label: 'AWGN' }]}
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
  const { t } = useLocale()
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
      title={t(
        'Llenado de agua en OFDM (48 subportadoras)',
        'OFDM water-filling (48 subcarriers)',
      )}
      readouts={
        <>
          <Readout
            label={t('Llenado de agua', 'Water-filling')}
            value={fix(water.total / n, 3)}
            unit="b/s/Hz"
            tone="power"
          />
          <Readout
            label={t('Potencia igual', 'Equal power')}
            value={fix(uniform / n, 3)}
            unit="b/s/Hz"
          />
          <Readout
            label={t('Subportadoras activas', 'Active subcarriers')}
            value={`${water.active}/${n}`}
          />
        </>
      }
      controls={
        <>
          <Slider
            label={t('SNR media', 'Mean SNR')}
            value={snrDb}
            min={-15}
            max={25}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setSnrDb}
          />
          <Slider
            label="$T_d B$"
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
          aria-label={t(
            'Potencia vertida sobre la ganancia inversa del canal en frecuencia',
            'Power poured over the inverse channel gain across frequency',
          )}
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
            {t('subportadora →', 'subcarrier →')}
          </SvgText>
        </svg>
      </div>
      <p className="mt-2 flex flex-wrap gap-x-5 text-[0.9rem]">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-power" />{' '}
          {t('potencia', 'power')}
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-line-strong" />{' '}
          {t('suelo', 'floor')} <span className="font-mono">1/|H|²</span>
        </span>
      </p>
    </Figure>
  )
}
