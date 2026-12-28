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
import { useLocale } from '@/lib/locale-context.ts'
import { useWidth } from '@/lib/use-width.ts'
import { fix, pct } from '@/lib/format.ts'

type UplinkScheme = 'first1' | 'first2' | 'share' | 'split' | 'fdma' | 'noise'

export function UplinkFigure() {
  const { t } = useLocale()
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
      ? t('Tiempo en la esquina A', 'Time on corner A')
      : scheme === 'split'
        ? t('Potencia de capa 2 ($1-\\theta$)', 'Layer-2 power ($1-\\theta$)')
        : t('Ancho de banda usuario 1 $a$', 'User 1 bandwidth $a$')
  return (
    <Figure
      title={t(
        'Región de capacidad del enlace ascendente (2 usuarios)',
        'Two-user uplink capacity region',
      )}
      readouts={
        <>
          <Readout
            label={t('Usuario 1', 'User 1')}
            value={fix(point.r1, 2)}
            unit="b/s/Hz"
            tone="rate"
          />
          <Readout
            label={t('Usuario 2', 'User 2')}
            value={fix(point.r2, 2)}
            unit="b/s/Hz"
            tone="peer"
          />
          <Readout
            label={t('Tasa suma', 'Sum rate')}
            value={fix(total, 2)}
            unit="b/s/Hz"
          />
          <Readout
            label={t('Tasa simétrica', 'Symmetric rate')}
            value={fix(r.symmetric, 2)}
            unit="b/s/Hz"
          />
          <Readout
            label={t('Eficiencia suma', 'Sum efficiency')}
            value={pct(total / r.sum, 1)}
          />
        </>
      }
      controls={
        <>
          <Segmented
            label={t('Esquema', 'Scheme')}
            value={scheme}
            onChange={setScheme}
            options={[
              {
                id: 'first1',
                name: t('SIC (primero usuario 1)', 'SIC (user 1 first)'),
              },
              {
                id: 'first2',
                name: t('SIC (primero usuario 2)', 'SIC (user 2 first)'),
              },
              { id: 'share', name: t('Tiempo compartido', 'Time sharing') },
              { id: 'split', name: t('División de tasa', 'Rate splitting') },
              { id: 'fdma', name: 'FDMA' },
              {
                id: 'noise',
                name: t('Interferencia como ruido', 'Treat as noise'),
              },
            ]}
          />
          <Slider
            label={t('SNR del usuario 1', 'User 1 SNR')}
            value={p1}
            min={-10}
            max={30}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setP1}
          />
          <Slider
            label={t('SNR del usuario 2', 'User 2 SNR')}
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
        title={t(
          'Región de capacidad del enlace ascendente para dos usuarios',
          'Uplink capacity region of two users',
        )}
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
  const { t } = useLocale()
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
      title={t(
        'Orden de decodificación SIC con tres usuarios',
        'Three-user SIC decoding order',
      )}
      readouts={
        <>
          <Readout
            label={t('Tasa suma', 'Sum rate')}
            value={fix(sum(rates), 3)}
            unit="b/s/Hz"
          />
          <Readout
            label={t('Usuario más débil', 'Weakest user')}
            value={pct(rateOf(2) / (alone[2] ?? 1), 1)}
            unit={t('de su tasa individual', 'of solo')}
          />
          <Readout
            label={t('Usuario más fuerte', 'Strongest user')}
            value={pct(rateOf(0) / (alone[0] ?? 1), 1)}
            unit={t('de su tasa individual', 'of solo')}
          />
        </>
      }
      controls={
        <>
          <Segmented
            label={t('Decodificar primero', 'Decode first')}
            value={order}
            onChange={setOrder}
            options={[
              {
                id: 'strong',
                name: t('Más fuerte primero', 'Strongest first'),
              },
              { id: 'weak', name: t('Más débil primero', 'Weakest first') },
            ]}
          />
          <Slider
            label={t('Salto de SNR entre usuarios', 'SNR step between users')}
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
        labelWidth={t('9.4rem', '8.4rem')}
        rows={[0, 1, 2].map((i) => ({
          label: `${t('Usuario', 'User')} ${i + 1}, ${fix(db[i] ?? 0, 0)} dB`,
          segments: [
            {
              value: rateOf(i),
              tone: 'rate' as const,
              name: t('tasa', 'rate'),
            },
            {
              value: (alone[i] ?? 0) - rateOf(i),
              tone: 'loss' as const,
              faint: true,
              name: t('pérdida por interferencia', 'interference loss'),
            },
          ],
          value: fix(rateOf(i), 2),
        }))}
      />
      <p className="mt-3 flex flex-wrap gap-x-5 text-[0.9rem]">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-rate" />{' '}
          {t('tasa (b/s/Hz)', 'rate (b/s/Hz)')}
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-loss/40" />{' '}
          {t('pérdida por interferencia', 'interference loss')}
        </span>
      </p>
    </Figure>
  )
}

export function CdmaFigure() {
  const { t } = useLocale()
  const [k, setK] = useState(8)
  const [snrDb, setSnrDb] = useState(5)
  const snr = fromDb(snrDb)
  return (
    <Figure
      title={t(
        'Tasa suma en enlace ascendente con $K$ usuarios iguales',
        'Uplink sum rate with $K$ equal users',
      )}
      readouts={
        <>
          <Readout
            label="SIC"
            value={fix(sicSum(snr, k), 2)}
            unit="b/s/Hz"
            tone="rate"
          />
          <Readout
            label={t('Interferencia como ruido', 'Treat as noise')}
            value={fix(cdmaSum(snr, k), 2)}
            unit="b/s/Hz"
            tone="loss"
          />
          <Readout
            label={t(
              'Límite para $K$ grande ($\\log_2 e$)',
              'Large-$K$ limit ($\\log_2 e$)',
            )}
            value="1.44"
            unit="b/s/Hz"
          />
        </>
      }
      controls={
        <>
          <Slider
            label={t('Usuarios $K$', 'Users $K$')}
            value={k}
            min={1}
            max={40}
            step={1}
            format={(v) => String(v)}
            onChange={setK}
          />
          <Slider
            label={t('SNR por usuario', 'Per-user SNR')}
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
        title={t(
          'Tasa suma frente al número de usuarios',
          'Sum rate against number of users',
        )}
        height={290}
        x={{
          min: 1,
          max: 40,
          label: t('Usuarios $K$', 'Users $K$'),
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
            name: 'SIC',
            tone: 'rate',
            points: curve((n) => sicSum(snr, n), 1, 40, 40),
          },
          {
            name: t('Interferencia como ruido (CDMA)', 'Treat as noise (CDMA)'),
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
  const { t } = useLocale()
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
  const fdma = linspace(0, 1, 61).map((v): Point => {
    const x = downlinkFdmaBest(strong, weak, v * awgn(weak))
    return [x.r1, x.r2]
  })
  return (
    <Figure
      title={t(
        'Región de capacidad del enlace descendente (2 usuarios)',
        'Two-user downlink capacity region',
      )}
      readouts={
        <>
          <Readout
            label={t('Usuario fuerte', 'Strong user')}
            value={fix(p.r1, 2)}
            unit="b/s/Hz"
            tone="rate"
          />
          <Readout
            label={t('Usuario débil', 'Weak user')}
            value={fix(p.r2, 2)}
            unit="b/s/Hz"
            tone="peer"
          />
          <Readout
            label={t('Usuario débil', 'Weak user')}
            value={pct(p.r2 / awgn(weak))}
            unit={t('de su tasa individual', 'of solo')}
          />
          <Readout
            label={t('Usuario fuerte (mejor FDMA)', 'Strong user (best FDMA)')}
            value={fix(f.r1, 2)}
            unit="b/s/Hz"
          />
        </>
      }
      controls={
        <>
          <Slider
            label={t(
              'Potencia usuario fuerte $\\alpha$',
              'Strong-user power $\\alpha$',
            )}
            value={alpha}
            min={0}
            max={1}
            step={0.01}
            format={(v) => pct(v)}
            onChange={setAlpha}
          />
          <Slider
            label={t('SNR del usuario 1', 'User 1 SNR')}
            value={g1Db}
            min={-5}
            max={40}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setG1}
          />
          <Slider
            label={t('SNR del usuario 2', 'User 2 SNR')}
            value={g2Db}
            min={-5}
            max={40}
            step={1}
            format={(v) => `${fix(v, 0)} dB`}
            onChange={setG2}
          />
        </>
      }
      note={t(
        'Las SNR suponen toda la potencia de la estación base; el usuario con mayor SNR se etiqueta como fuerte.',
        'SNRs assume full base-station power; the higher-SNR user is labeled strong.',
      )}
    >
      <Chart
        title={t(
          'Regiones de tasa del enlace descendente',
          'Downlink rate regions',
        )}
        height={360}
        parametric
        legend
        x={{
          min: 0,
          max: awgn(strong) * 1.08,
          label: t('Usuario fuerte, b/s/Hz', 'Strong user, b/s/Hz'),
        }}
        y={{
          min: 0,
          max: awgn(weak) * 1.12,
          label: t('Usuario débil, b/s/Hz', 'Weak user, b/s/Hz'),
        }}
        series={[
          {
            name: t('Superposición con SIC', 'Superposition with SIC'),
            tone: 'rate',
            points: noma,
          },
          {
            name: t('Mejor FDMA', 'Best FDMA'),
            tone: 'ink',
            dash: true,
            points: fdma,
          },
          {
            name: t('Tiempo compartido', 'Time sharing'),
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
  const { t } = useLocale()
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
      title={t(
        'Constelaciones QPSK superpuestas',
        'Superposed QPSK constellations',
      )}
      readouts={
        <>
          <Readout
            label={t('Débil en el borde', 'Weak at edge')}
            value={fix(far(fromDb(farDb)), 2)}
            unit="b/s/Hz"
          />
          <Readout
            label={t('Débil en el usuario cercano', 'Weak at near user')}
            value={fix(far(fromDb(nearDb)), 2)}
            unit="b/s/Hz"
          />
          <Readout
            label={t('Fuerte tras SIC', 'Strong after SIC')}
            value={fix(awgn(alpha * fromDb(nearDb)), 2)}
            unit="b/s/Hz"
          />
        </>
      }
      controls={
        <>
          <Slider
            label={t(
              'Potencia usuario fuerte $\\alpha$',
              'Strong-user power $\\alpha$',
            )}
            value={alpha}
            min={0}
            max={0.4}
            step={0.01}
            format={(v) => pct(v)}
            onChange={setAlpha}
          />
          <Slider
            label={t('SNR usuario fuerte', 'Strong-user SNR')}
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
            label={t('SNR usuario débil', 'Weak-user SNR')}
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
      note={t(
        'El cuadrante lleva los bits del usuario débil; el color marca el subpunto del usuario fuerte. Los valores muestran límites de códigos gaussianos, que pueden superar 2 bits.',
        "Quadrant carries the weak user's bits; color marks the strong user's sub-point. Readouts show Gaussian-code limits, which can exceed 2 bits.",
      )}
    >
      <div ref={ref}>
        <svg
          role="img"
          aria-label={t(
            'Constelación recibida en el usuario fuerte y en el débil',
            'Received constellation at the strong and at the weak user',
          )}
          width={width}
          height={stacked ? 2 * panel + 60 : panel + 26}
          className="chart block max-w-full"
        >
          <g
            transform={`translate(${stacked ? (width - panel) / 2 : (width - 2 * panel - 24) / 2} 0)`}
          >
            {draw(nearDb, 3, t('en el usuario fuerte', 'at the strong user'))}
          </g>
          <g
            transform={
              stacked
                ? `translate(${(width - panel) / 2} ${panel + 34})`
                : `translate(${(width + 24) / 2} 0)`
            }
          >
            {draw(farDb, 9, t('en el usuario débil', 'at the weak user'))}
          </g>
        </svg>
      </div>
    </Figure>
  )
}

const USER_COUNTS = [1, 2, 4, 8, 16, 32] as const

export function SumCapacityFigure() {
  const { t } = useLocale()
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
      title={t(
        'Capacidad suma en enlace ascendente multiusuario',
        'Multiuser uplink sum capacity',
      )}
      readouts={
        <>
          <Readout
            label={t('Mejor usuario (CSIT)', 'Best user (CSIT)')}
            value={fix(best, 2)}
            unit="b/s/Hz"
            tone="power"
          />
          <Readout
            label={t('Todos los usuarios (sin CSIT)', 'All users (no CSIT)')}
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
          <Readout label="AWGN" value={fix(awgn(snr), 2)} unit="b/s/Hz" />
        </>
      }
      controls={
        <>
          <Slider
            label={t('Usuarios $K$', 'Users $K$')}
            value={logK}
            min={0}
            max={5}
            step={1}
            format={(v) => String(2 ** v)}
            onChange={setLogK}
          />
          <Slider
            label={t('SNR media total ($KP/N_0$)', 'Total mean SNR ($KP/N_0$)')}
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
        title={t(
          'Capacidad suma frente al número de usuarios',
          'Sum capacity against number of users',
        )}
        x={{
          min: 0,
          max: 5,
          label: t('Usuarios $K$', 'Users $K$'),
          discrete: true,
          ticks: [0, 1, 2, 3, 4, 5],
          format: (v) => String(2 ** v),
        }}
        y={{
          min: 0,
          max: top,
          label: t('Tasa suma, b/s/Hz', 'Sum rate, b/s/Hz'),
        }}
        readX={(v) => `K = ${Math.round(2 ** v)}`}
        series={[
          {
            name: t('Mejor usuario (CSIT)', 'Best user (CSIT)'),
            tone: 'power',
            points: data.best.map(([x, y]): Point => [Math.log2(x), y]),
          },
          {
            name: 'AWGN',
            tone: 'ink',
            dash: true,
            points: USER_COUNTS.map((n): Point => [Math.log2(n), awgn(snr)]),
          },
          {
            name: t('Todos los usuarios (sin CSIT)', 'All users (no CSIT)'),
            tone: 'rate',
            points: data.all.map(([x, y]): Point => [Math.log2(x), y]),
          },
          {
            name: 'FDMA',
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
  const { t } = useLocale()
  const [k, setK] = useState(8)
  return (
    <Figure
      title={t(
        'El mejor de $K$ usuarios Rayleigh',
        'Best of $K$ Rayleigh users',
      )}
      readouts={
        <>
          <Readout
            label="$\E[\beta_{\max}]$"
            value={fix(harmonic(k), 2)}
            tone="rate"
          />
          <Readout
            label={t('Ganancia media', 'Mean gain')}
            value={fix(toDb(harmonic(k)), 1)}
            unit="dB"
          />
          <Readout
            label="$\Pr(\beta_{\max} < 0.5)$"
            value={pct((1 - Math.exp(-0.5)) ** k, 2)}
            tone="loss"
          />
        </>
      }
      controls={
        <Slider
          label={t('Usuarios $K$', 'Users $K$')}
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
        title={t(
          'Densidad de la mayor de K energías exponenciales',
          'Density of the largest of K exponential energies',
        )}
        height={270}
        x={{ min: 0, max: 10, label: t('Energía del canal', 'Channel energy') }}
        y={{
          min: 0,
          max: 1,
          label: t('Densidad de probabilidad', 'Probability density'),
        }}
        series={[
          {
            name: t('Mejor usuario', 'Best user'),
            tone: 'rate',
            points: curve((x) => selectionPdf(x, k), 0, 10, 201),
          },
          {
            name: t('Un usuario cualquiera', 'Any one user'),
            tone: 'soft',
            dash: true,
            points: curve((x) => selectionPdf(x, 1), 0, 10, 101),
          },
        ]}
        marks={[]}
        verticals={[
          {
            at: harmonic(k),
            label: t('media del mejor', 'mean of the best'),
            labelY: 0.1,
          },
        ]}
      />
    </Figure>
  )
}

export function OnOffFigure() {
  const { t } = useLocale()
  const [on, setOn] = useState(0.2)
  const [k, setK] = useState(5)
  const [snrDb, setSnrDb] = useState(3)
  const r = onOff(fromDb(snrDb), k, on)
  return (
    <Figure
      title={t(
        'Planificación multiusuario ON/OFF',
        'ON/OFF multiuser scheduling',
      )}
      readouts={
        <>
          <Readout
            label={t('Tiempo activo', 'Active time')}
            value={pct(r.active, 1)}
            tone="rate"
          />
          <Readout
            label={t('Oportunista', 'Opportunistic')}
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
            label={t('Probabilidad ON $p$', 'ON probability $p$')}
            value={on}
            min={0.05}
            max={0.95}
            step={0.05}
            format={(v) => pct(v)}
            onChange={setOn}
          />
          <Slider
            label={t('Usuarios $K$', 'Users $K$')}
            value={k}
            min={1}
            max={40}
            step={1}
            format={(v) => String(v)}
            onChange={setK}
          />
          <Slider
            label={t('SNR media total', 'Total mean SNR')}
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
        title={t(
          'Fracción del tiempo en que algún usuario está ON',
          'Share of time that some user is ON',
        )}
        height={270}
        x={{
          min: 1,
          max: 40,
          label: t('Usuarios $K$', 'Users $K$'),
          ticks: [1, 10, 20, 30, 40],
          discrete: true,
        }}
        y={{
          min: 0,
          max: 1,
          label: t('Grados de libertad en uso', 'Degrees of freedom in use'),
          format: (v) => pct(v),
        }}
        readX={(v) => `K = ${Math.round(v)}`}
        readY={(v) => pct(v, 1)}
        series={[
          {
            name: t('Oportunista, $1-(1-p)^K$', 'Opportunistic, $1-(1-p)^K$'),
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

export function SchedulerFigure() {
  const { t } = useLocale()
  const [policy, setPolicy] = useState<Scheduler>('proportional')
  const [gap, setGap] = useState(8)
  const [seed, setSeed] = useState(2)
  const policies: ReadonlyArray<{ id: Scheduler; name: string }> = [
    { id: 'round-robin', name: t('Por turnos', 'Round-robin') },
    { id: 'max-rate', name: t('Tasa máxima', 'Max rate') },
    {
      id: 'proportional',
      name: t('Proporcionalmente justa', 'Proportional fair'),
    },
  ]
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
      title={t(
        'Planificador con desvanecimiento para dos usuarios',
        'Two-user fading scheduler',
      )}
      readouts={
        <>
          <Readout
            label={t('Tasa suma', 'Sum rate')}
            value={fix(sum(run.rates), 2)}
            unit="b/s/Hz"
          />
          <Readout
            label={t('Tiempo del usuario 1', 'User 1 airtime')}
            value={pct(run.airtime[0] ?? 0)}
            tone="rate"
          />
          <Readout
            label={t('Tiempo del usuario 2', 'User 2 airtime')}
            value={pct(run.airtime[1] ?? 0)}
            tone="peer"
          />
        </>
      }
      controls={
        <>
          <Segmented
            label={t('Planificador', 'Scheduler')}
            value={policy}
            onChange={setPolicy}
            options={policies}
          />
          <Slider
            label={t('Brecha de SNR del usuario 2', 'User 2 SNR gap')}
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
              {t('Remuestrear', 'Resample')}
            </Button>
          </div>
        </>
      }
      note={t(
        '1200 ranuras simuladas a potencia constante (se muestran 240); la franja inferior marca el usuario atendido.',
        '1200 simulated slots at constant power (240 shown); bottom strip marks the scheduled user.',
      )}
    >
      <Chart
        title={t(
          'SNR de dos usuarios con desvanecimiento en el tiempo y usuario atendido',
          'SNR of two fading users over time and the user served',
        )}
        x={{
          min: 0,
          max: shown - 1,
          label: t('Ranura', 'Slot'),
          discrete: true,
        }}
        y={{ min: -20, max: 25, label: 'SNR, dB' }}
        readX={(v) => `${t('ranura', 'slot')} ${Math.round(v)}`}
        readY={(v) => `${fix(v, 1)} dB`}
        series={means.map((_, u) => ({
          name: `${t('Usuario', 'User')} ${u + 1}`,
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
          {t(
            'Tasa media en la simulación, b/s/Hz',
            'Average rate over the run, b/s/Hz',
          )}
        </p>
        <Bars
          max={top}
          labelWidth={t('5.5rem', '4.5rem')}
          rows={run.rates.map((r, u) => ({
            label: `${t('Usuario', 'User')} ${u + 1}`,
            segments: [{ value: r, tone: tones[u] ?? 'rate' }],
            value: fix(r, 2),
          }))}
        />
      </div>
    </Figure>
  )
}
