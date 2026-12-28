import { useState } from 'react'
import { Chart } from '@/components/Chart.tsx'
import { Button, Slider } from '@/components/controls.tsx'
import { Figure, Readout } from '@/components/Figure.tsx'
import { SvgText } from '@/components/SvgText.tsx'
import { F, linspace } from '@/domain/math.ts'
import { makeRng } from '@/domain/rng.ts'
import { blockRate, kraftSum, typicalSet } from '@/domain/source.ts'
import { useLocale } from '@/lib/locale-context.ts'
import { useWidth } from '@/lib/use-width.ts'
import { fix, pct, prob } from '@/lib/format.ts'

/** Shortest-first prefix code for the given lengths, null when they do not fit. */
function canonicalCode(
  lengths: ReadonlyArray<number>,
): ReadonlyArray<string> | null {
  if (kraftSum(lengths) > 1) {
    return null
  }
  const order = lengths
    .map((length, index) => ({ length, index }))
    .sort((a, b) => a.length - b.length || a.index - b.index)
  const codes = lengths.map(() => '')
  let next = 0
  for (const { length, index } of order) {
    codes[index] = Math.round(next * 2 ** length)
      .toString(2)
      .padStart(length, '0')
    next += 2 ** -length
  }
  return codes
}

const NAMES = ['A', 'B', 'C', 'D'] as const

export function KraftFigure() {
  const { t } = useLocale()
  const [lengths, setLengths] = useState<ReadonlyArray<number>>([1, 2, 3, 3])
  const { ref, width } = useWidth()
  const total = kraftSum(lengths)
  const codes = canonicalCode(lengths)
  const scale = (width - 2) / Math.max(1, total)
  const order = lengths
    .map((length, index) => ({ length, index }))
    .sort((a, b) => a.length - b.length || a.index - b.index)
  const cells = order.map(({ length, index }, i) => ({
    index,
    size: 2 ** -length,
    from: kraftSum(order.slice(0, i).map((o) => o.length)),
  }))
  return (
    <Figure
      title={t(
        'Presupuesto de Kraft para cuatro palabras código',
        'Kraft budget for four codewords',
      )}
      readouts={
        <>
          <Readout
            label={t('Suma de Kraft', 'Kraft sum')}
            value={fix(total, 4)}
          />
          {NAMES.map((name, i) => (
            <Readout
              key={name}
              label={t(`Código ${name}`, `Code ${name}`)}
              value={codes?.[i] ?? t('ninguno', 'none')}
            />
          ))}
        </>
      }
      controls={NAMES.map((name, i) => (
        <Slider
          key={name}
          label={t(`Longitud ${name}`, `Length ${name}`)}
          value={lengths[i] ?? 1}
          min={1}
          max={5}
          step={1}
          format={(v) => (v === 1 ? '1 bit' : `${v} bits`)}
          onChange={(v) => {
            setLengths(lengths.map((l, j) => (j === i ? v : l)))
          }}
        />
      ))}
    >
      <div ref={ref}>
        <svg
          role="img"
          aria-label={t(
            'Fracciones del presupuesto de Kraft ocupadas por cada palabra código',
            'Slices of the Kraft budget taken by each codeword',
          )}
          width={width}
          height={104}
          className="chart block max-w-full"
        >
          <rect x={0} y={20} width={scale} height={48} fill="var(--tint)" />
          {cells.map((cell) => {
            const over = cell.from + cell.size > 1 + 1e-12
            return (
              <g key={cell.index}>
                <rect
                  x={cell.from * scale}
                  y={20}
                  width={Math.max(1, cell.size * scale - 2)}
                  height={48}
                  rx={2}
                  fill={over ? 'var(--loss)' : 'var(--rate)'}
                />
                {cell.size * scale > 18 ? (
                  <text
                    x={(cell.from + cell.size / 2) * scale}
                    y={49}
                    textAnchor="middle"
                    style={{ fill: 'var(--sheet)', fontWeight: 600 }}
                  >
                    {NAMES[cell.index]}
                  </text>
                ) : null}
              </g>
            )
          })}
          <line
            x1={scale}
            x2={scale}
            y1={12}
            y2={76}
            stroke="var(--ink)"
            strokeWidth="2"
          />
          <text x={0} y={96} className="num">
            0
          </text>
          <text x={scale} y={96} textAnchor="end" className="num">
            1
          </text>
          {total > 1 ? (
            <SvgText x={0} y={12} className="label">
              {t(
                'Suma Kraft > 1 (sin código prefijo)',
                'Kraft sum exceeds 1 (no prefix code)',
              )}
            </SvgText>
          ) : null}
        </svg>
      </div>
    </Figure>
  )
}

const BLOCKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

export function BlockCodingFigure() {
  const { t } = useLocale()
  const [p, setP] = useState(0.1)
  const [n, setN] = useState(3)
  const h = F(p)
  const rate = blockRate(p, n)
  return (
    <Figure
      title={t('Codificación Huffman por bloques', 'Block Huffman coding')}
      readouts={
        <>
          <Readout
            label={t(`Tasa ($N=${n}$)`, `Rate ($N=${n}$)`)}
            value={fix(rate, 4)}
            unit={t('bits/símbolo', 'bits/sym')}
            tone="rate"
          />
          <Readout
            label={t('Entropía $H$', 'Entropy $H$')}
            value={fix(h, 4)}
            unit={t('bits/símbolo', 'bits/sym')}
          />
          <Readout
            label={t('Palabras código ($2^N$)', 'Codewords ($2^N$)')}
            value={String(2 ** n)}
          />
        </>
      }
      controls={
        <>
          <Slider
            label="$\Pr(X=1)$"
            value={p}
            min={0.01}
            max={0.5}
            step={0.01}
            format={(v) => fix(v)}
            onChange={setP}
          />
          <Slider
            label={t('Longitud de bloque $N$', 'Block length $N$')}
            value={n}
            min={1}
            max={10}
            step={1}
            format={(v) => String(v)}
            onChange={setN}
          />
        </>
      }
    >
      <Chart
        title={t(
          'Bits por símbolo de fuente frente a la longitud de bloque',
          'Bits per source symbol against block length',
        )}
        x={{
          min: 1,
          max: 10,
          label: t('Longitud de bloque $N$', 'Block length $N$'),
          ticks: BLOCKS,
          discrete: true,
        }}
        y={{ min: 0, max: 1.2, label: t('Bits/símbolo', 'Bits/symbol') }}
        readX={(v) => `N = ${Math.round(v)}`}
        series={[
          {
            name: 'Huffman',
            tone: 'rate',
            points: BLOCKS.map((b) => [b, blockRate(p, b)]),
          },
          {
            name: t('Cota superior $H + 1/N$', 'Upper bound $H + 1/N$'),
            tone: 'soft',
            dash: true,
            thin: true,
            points: linspace(1, 10, 37).map((b) => [b, h + 1 / b]),
          },
        ]}
        horizontals={[{ at: h, label: '$H$' }]}
        marks={[{ x: n, y: rate, tone: 'rate' }]}
      />
    </Figure>
  )
}

export function SphereHardeningFigure() {
  const { t } = useLocale()
  const [logN, setLogN] = useState(2)
  const [seed, setSeed] = useState(1)
  const n = 2 ** logN
  const { ref, width } = useWidth()
  const rng = makeRng(seed * 7919 + n)
  const samples = Array.from({ length: 160 }, () => {
    let total = 0
    for (let i = 0; i < n; i += 1) {
      total += rng.normal() ** 2
    }
    return { radius: Math.sqrt(total / n), angle: 2 * Math.PI * rng.uniform() }
  })
  const size = Math.min(width, 340)
  const unit = size / 2 / 2.4
  const inside =
    samples.filter((s) => Math.abs(s.radius - 1) < 0.1).length / samples.length
  return (
    <Figure
      title={t(
        'Endurecimiento esférico de un vector de ruido',
        'Sphere hardening of a noise vector',
      )}
      readouts={
        <>
          <Readout
            label={t(
              'A menos del 10% de $\\sqrt{N}\\,\\sigma$',
              'Within 10% of $\\sqrt{N}\\,\\sigma$',
            )}
            value={pct(inside)}
          />
          <Readout
            label={t(
              'Dispersión relativa ($\\approx 1/\\sqrt{2N}$)',
              'Relative spread ($\\approx 1/\\sqrt{2N}$)',
            )}
            value={fix(1 / Math.sqrt(2 * n), 3)}
          />
        </>
      }
      controls={
        <>
          <Slider
            label={t('Dimensión $N$', 'Dimension $N$')}
            value={logN}
            min={0}
            max={10}
            step={1}
            format={(v) => String(2 ** v)}
            onChange={setLogN}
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
        'El radio muestra $\\|\\mathbf w\\|/(\\sqrt{N}\\,\\sigma)$ para 160 vectores aleatorios; los ángulos son arbitrarios.',
        'Radius shows $\\|\\mathbf w\\|/(\\sqrt{N}\\,\\sigma)$ for 160 random vectors; angles are arbitrary.',
      )}
    >
      <div ref={ref}>
        <svg
          role="img"
          aria-label={t(
            'Los vectores de ruido se concentran en una esfera al crecer N',
            'Noise vectors gather on a sphere as N grows',
          )}
          width={width}
          height={size}
          className="chart block max-w-full"
        >
          <g transform={`translate(${width / 2} ${size / 2})`}>
            <circle
              r={unit}
              fill="none"
              stroke="var(--ink)"
              strokeWidth="1.5"
            />
            <circle r={2.5} fill="var(--ink)" />
            {samples.map((s, i) => (
              <circle
                key={i}
                cx={unit * s.radius * Math.cos(s.angle)}
                cy={unit * s.radius * Math.sin(s.angle)}
                r={3.5}
                fill="var(--loss)"
                stroke="var(--sheet)"
              />
            ))}
          </g>
        </svg>
      </div>
    </Figure>
  )
}

export function TypicalSetFigure() {
  const { t } = useLocale()
  const [p, setP] = useState(0.2)
  const [logN, setLogN] = useState(6)
  const [delta, setDelta] = useState(0.1)
  const n = 2 ** logN
  const h = F(p)
  const set = typicalSet(p, n, delta)
  const top = Math.max(...set.classes.map((c) => c.prob)) * 1.12
  const typical = set.classes.filter((c) => c.typical)
  const lo = typical[0]?.ones
  const hi = typical.at(-1)?.ones
  return (
    <Figure
      title={t(
        'Conjunto típico de una fuente binaria',
        'Typical set of a binary source',
      )}
      readouts={
        <>
          <Readout
            label={t(
              'Probabilidad del conjunto típico',
              'Typical set probability',
            )}
            value={prob(set.probability)}
            tone="power"
          />
          <Readout
            label={t('Secuencias típicas', 'Typical count')}
            value={
              typical.length === 0
                ? t('ninguna', 'none')
                : `2^${fix(n * set.rate, 1)}`
            }
          />
          <Readout
            label={t('Secuencias totales', 'Total sequences')}
            value={`2^${n}`}
          />
          <Readout label="$N H(X)$" value={fix(n * h, 1)} unit="bits" />
        </>
      }
      controls={
        <>
          <Slider
            label="$\Pr(X=1)$"
            value={p}
            min={0.05}
            max={0.45}
            step={0.01}
            format={(v) => fix(v)}
            onChange={setP}
          />
          <Slider
            label={t('Longitud de secuencia $N$', 'Sequence length $N$')}
            value={logN}
            min={3}
            max={11}
            step={1}
            format={(v) => String(2 ** v)}
            onChange={setLogN}
          />
          <Slider
            label={t('Tolerancia $\\delta$', 'Tolerance $\\delta$')}
            value={delta}
            min={0.02}
            max={0.2}
            step={0.01}
            format={(v) => `${fix(v)} bits`}
            onChange={setDelta}
          />
        </>
      }
    >
      <Chart
        title={t(
          'Probabilidad según la fracción de unos',
          'Probability by fraction of ones',
        )}
        x={{ min: 0, max: 1, label: t('Fracción de unos', 'Fraction of ones') }}
        y={{
          min: 0,
          max: top,
          label: t('Probabilidad', 'Probability'),
          format: (v) => String(Number(v.toPrecision(2))),
        }}
        series={[]}
        verticals={[{ at: p, label: '$p$' }]}
        under={(s) => {
          const w = Math.max(1, (s.right - s.left) / (n + 1) - 1)
          return (
            <>
              {lo === undefined || hi === undefined ? null : (
                <rect
                  x={s.x((lo - 0.5) / n)}
                  width={s.x((hi + 0.5) / n) - s.x((lo - 0.5) / n)}
                  y={s.top}
                  height={s.bottom - s.top}
                  fill="var(--power-wash)"
                />
              )}
              {set.classes
                .filter((c) => c.prob > top * 1e-4)
                .map((c) => (
                  <rect
                    key={c.ones}
                    x={s.x(c.ones / n) - w / 2}
                    y={s.y(c.prob)}
                    width={w}
                    height={s.bottom - s.y(c.prob)}
                    fill={c.typical ? 'var(--power)' : 'var(--line-strong)'}
                  />
                ))}
            </>
          )
        }}
      />
      <p className="mt-2 flex flex-wrap gap-x-5 text-[0.9rem]">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-power" />{' '}
          {t('típica', 'typical')}
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-line-strong" />{' '}
          {t('no típica', 'not typical')}
        </span>
      </p>
    </Figure>
  )
}
