import { useState } from 'react'
import { Chart } from '@/components/Chart.tsx'
import { Segmented, Slider } from '@/components/controls.tsx'
import { Figure, Readout } from '@/components/Figure.tsx'
import { curve } from '@/components/scale.ts'
import { SvgText } from '@/components/SvgText.tsx'
import {
  randomCodingExponent,
  bestBlockError,
  bscCapacity,
  fanoBitErrorFloor,
  repetitionError,
  simulateBlocks,
} from '@/domain/coding.ts'
import {
  bec,
  blahutArimoto,
  bsc,
  cascadeFlip,
  channelEntropies,
  mutualInformation,
  zChannel,
  type Channel,
} from '@/domain/dmc.ts'
import { F } from '@/domain/math.ts'
import { useLocale } from '@/lib/locale-context.ts'
import { useWidth } from '@/lib/use-width.ts'
import { fix, pct, prob } from '@/lib/format.ts'

type Kind = 'bsc' | 'bec' | 'z'

const KINDS: Record<
  Kind,
  { readonly make: (p: number) => Channel; readonly outputs: Array<string> }
> = {
  bsc: { make: bsc, outputs: ['0', '1'] },
  bec: { make: bec, outputs: ['0', '?', '1'] },
  z: { make: zChannel, outputs: ['0', '1'] },
}

function Branches({
  channel,
  outputs,
  input,
}: {
  readonly channel: Channel
  readonly outputs: ReadonlyArray<string>
  readonly input: ReadonlyArray<number>
}) {
  const { t } = useLocale()
  const { ref, width } = useWidth(300)
  const h = 210
  const x1 = 34
  const x2 = width - 34
  const inY = (i: number) => 44 + i * 122
  const outY = (j: number) => 44 + (j * 122) / (outputs.length - 1)
  return (
    <div ref={ref}>
      <svg
        role="img"
        aria-label={t(
          'Ramas de símbolos enviados a recibidos, con grosor proporcional a la probabilidad',
          'Branches from sent to received symbols, thickness proportional to probability',
        )}
        width={width}
        height={h}
        className="chart block max-w-full"
      >
        <text x={x1} y={14} textAnchor="middle">
          {t('enviado', 'sent')}
        </text>
        <text x={x2} y={14} textAnchor="middle">
          {t('recibido', 'received')}
        </text>
        {channel.flatMap((row, i) =>
          row.map((w, j) => {
            const joint = w * (input[i] ?? 0)
            const wrong = outputs[j] !== String(i)
            return w <= 0 ? null : (
              <line
                key={`${i}${j}`}
                x1={x1 + 17}
                y1={inY(i)}
                x2={x2 - 17}
                y2={outY(j)}
                stroke={wrong ? 'var(--loss)' : 'var(--rate)'}
                strokeWidth={1 + 15 * joint}
                strokeDasharray={wrong ? '9 5' : undefined}
              />
            )
          }),
        )}
        {[0, 1].map((i) => (
          <g key={i}>
            <circle
              cx={x1}
              cy={inY(i)}
              r={17}
              fill="var(--sheet)"
              stroke="var(--ink)"
              strokeWidth="1.5"
            />
            <text
              x={x1}
              y={inY(i) + 5}
              textAnchor="middle"
              className="label num"
            >
              {i}
            </text>
          </g>
        ))}
        {outputs.map((name, j) => (
          <g key={name}>
            <circle
              cx={x2}
              cy={outY(j)}
              r={17}
              fill="var(--sheet)"
              stroke="var(--ink)"
              strokeWidth="1.5"
            />
            <text
              x={x2}
              y={outY(j) + 5}
              textAnchor="middle"
              className="label num"
            >
              {name}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}

export function ChannelExplorerFigure() {
  const { t } = useLocale()
  const [kind, setKind] = useState<Kind>('z')
  const [p, setP] = useState(0.5)
  const [q, setQ] = useState(0.5)
  const { make, outputs } = KINDS[kind]
  const w = make(p)
  const e = channelEntropies(w, [1 - q, q])
  const best = blahutArimoto(w)
  const bestQ = best.capacity < 1e-6 ? 0.5 : (best.input[1] ?? 0.5)
  return (
    <Figure
      title={t(
        'Información mutua de un canal binario',
        'Binary channel mutual information',
      )}
      readouts={
        <>
          <Readout
            label="$I(X;Y)$"
            value={fix(e.mi, 4)}
            unit={t('bits/uso', 'bits/use')}
            tone="rate"
          />
          <Readout
            label="$H(X|Y)$"
            value={fix(e.hxGivenY, 4)}
            unit={t('bits/uso', 'bits/use')}
            tone="loss"
          />
          <Readout
            label={t('Capacidad $C$', 'Capacity $C$')}
            value={fix(best.capacity, 4)}
            unit={t('bits/uso', 'bits/use')}
          />
          <Readout
            label={t('$q$ óptimo', 'Optimal $q$')}
            value={
              best.capacity < 1e-6 ? t('cualquiera', 'any') : fix(bestQ, 3)
            }
          />
        </>
      }
      controls={
        <>
          <Segmented
            label={t('Canal', 'Channel')}
            value={kind}
            onChange={setKind}
            options={[
              { id: 'z', name: t('Canal Z', 'Z-channel') },
              { id: 'bsc', name: 'BSC' },
              { id: 'bec', name: 'BEC' },
            ]}
          />
          <Slider
            label={t('Probabilidad de error $p$', 'Error probability $p$')}
            value={p}
            min={0}
            max={1}
            step={0.01}
            format={(v) => fix(v)}
            onChange={setP}
          />
          <Slider
            label={t('Entrada $\\Pr(X=1) = q$', 'Input $\\Pr(X=1) = q$')}
            value={q}
            min={0}
            max={1}
            step={0.01}
            format={(v) => fix(v)}
            onChange={setQ}
          />
        </>
      }
    >
      <div className="grid gap-x-8 gap-y-4 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
        <Branches channel={w} outputs={outputs} input={[1 - q, q]} />
        <Chart
          title={t(
            'Información mutua frente a la probabilidad de entrada',
            'Mutual information vs. input probability',
          )}
          height={250}
          x={{
            min: 0,
            max: 1,
            label: t('Prob. de entrada $q$', 'Input probability $q$'),
          }}
          y={{
            min: 0,
            max: 1,
            label: t('$I(X;Y)$, bits/uso', '$I(X;Y)$, bits/use'),
          }}
          series={[
            {
              name: t('Información mutua', 'Mutual information'),
              tone: 'rate',
              points: curve((a) => mutualInformation(w, [1 - a, a]), 0, 1, 81),
            },
          ]}
          marks={[
            { x: bestQ, y: best.capacity, tone: 'ink', hollow: true },
            { x: q, y: e.mi, tone: 'rate' },
          ]}
        />
      </div>
    </Figure>
  )
}

export function CascadeFigure() {
  const { t } = useLocale()
  const [p, setP] = useState(0.05)
  const [hops, setHops] = useState(4)
  const flip = cascadeFlip(p, hops)
  return (
    <Figure
      title={t('Relés binarios en cascada', 'Cascaded binary relays')}
      readouts={
        <>
          <Readout
            label={t('Reenvío sin decodificar', 'Forward raw bits')}
            value={fix(1 - F(flip), 3)}
            unit={t('bits/uso', 'bits/use')}
            tone="loss"
          />
          <Readout
            label={t('Decodificar y reenviar', 'Decode-and-forward')}
            value={fix(1 - F(p), 3)}
            unit={t('bits/uso', 'bits/use')}
            tone="rate"
          />
          <Readout
            label={t('Tasa de error extremo a extremo', 'End-to-end flip rate')}
            value={pct(flip, 1)}
          />
        </>
      }
      controls={
        <>
          <Slider
            label={t(
              'Probabilidad de error por salto $p$',
              'Hop flip probability $p$',
            )}
            value={p}
            min={0.01}
            max={0.3}
            step={0.01}
            format={(v) => fix(v)}
            onChange={setP}
          />
          <Slider
            label={t('Saltos', 'Hops')}
            value={hops}
            min={1}
            max={20}
            step={1}
            format={(v) => String(v)}
            onChange={setHops}
          />
        </>
      }
    >
      <Chart
        title={t(
          'Capacidad de la cadena frente al número de saltos',
          'Capacity of the chain against the number of hops',
        )}
        x={{
          min: 1,
          max: 20,
          label: t('Saltos', 'Hops'),
          ticks: [1, 5, 10, 15, 20],
          discrete: true,
        }}
        y={{
          min: 0,
          max: 1,
          label: t('Capacidad, bits/uso', 'Capacity, bits/use'),
        }}
        readX={(v) =>
          v === 1
            ? t('1 salto', '1 hop')
            : t(`${fix(v, 0)} saltos`, `${fix(v, 0)} hops`)
        }
        series={[
          {
            name: t('Decodificar y reenviar', 'Decode-and-forward'),
            tone: 'rate',
            points: curve(() => 1 - F(p), 1, 20, 20),
          },
          {
            name: t('Reenvío sin decodificar', 'Forward raw bits'),
            tone: 'loss',
            dash: true,
            points: curve((n) => 1 - F(cascadeFlip(p, n)), 1, 20, 20),
          },
        ]}
        marks={[
          { x: hops, y: 1 - F(p), tone: 'rate' },
          { x: hops, y: 1 - F(flip), tone: 'loss' },
        ]}
      />
    </Figure>
  )
}

export function RepetitionFigure() {
  const { t } = useLocale()
  const [p, setP] = useState(0.1)
  const [k, setK] = useState(1)
  const n = 2 * k + 1
  const c = bscCapacity(p)
  const error = repetitionError(p, n)
  const points = Array.from({ length: 21 }, (_, i) => 2 * i + 1)
  const lowest = 10 ** Math.floor(Math.log10(repetitionError(p, 41)))
  return (
    <Figure
      title={t(
        'Código de repetición frente a capacidad',
        'Repetition coding vs. capacity',
      )}
      readouts={
        <>
          <Readout
            label={
              n === 1
                ? t('Sin codificar ($n=1$)', 'Uncoded ($n=1$)')
                : t(`Repetición ($n=${n}$)`, `Repetition ($n=${n}$)`)
            }
            value={prob(error)}
            unit="BER"
            tone="loss"
          />
          <Readout
            label={t('Tasa $1/n$', 'Rate $1/n$')}
            value={fix(1 / n, 3)}
            unit={t('bits/uso', 'bits/use')}
          />
          <Readout
            label={t('Capacidad $C$', 'Capacity $C$')}
            value={fix(c, 3)}
            unit={t('bits/uso', 'bits/use')}
            tone="rate"
          />
        </>
      }
      controls={
        <>
          <Slider
            label={t('Probabilidad de error $p$', 'Flip probability $p$')}
            value={p}
            min={0.01}
            max={0.3}
            step={0.01}
            format={(v) => fix(v)}
            onChange={setP}
          />
          <Slider
            label={t('Repeticiones $n$', 'Repetitions $n$')}
            value={k}
            min={0}
            max={20}
            step={1}
            format={(v) => String(2 * v + 1)}
            onChange={setK}
          />
        </>
      }
    >
      <Chart
        title={t(
          'Probabilidad de error frente a la tasa para códigos de repetición',
          'Error probability against rate for repetition codes',
        )}
        x={{
          min: 0,
          max: 1,
          label: t('Tasa $R$, bits/uso', 'Rate $R$, bits/use'),
        }}
        y={{
          min: lowest,
          max: 1,
          log: true,
          label: t('Prob. de error de bit', 'Bit error probability'),
        }}
        series={[]}
        verticals={[
          {
            at: c,
            label: t('capacidad', 'capacity'),
            tone: 'rate',
            labelY: 0.86,
          },
        ]}
        under={(s) => (
          <rect
            x={s.left}
            width={s.x(c) - s.left}
            y={s.top}
            height={s.bottom - s.top}
            fill="var(--rate-wash)"
          />
        )}
        marks={[
          ...points
            .filter((m) => m !== n)
            .map((m) => ({
              x: 1 / m,
              y: repetitionError(p, m),
              tone: 'loss' as const,
              hollow: true,
            })),
          { x: 1 / n, y: error, tone: 'loss' as const },
        ]}
      />
    </Figure>
  )
}

/** Received words of length 8 as cells, grouped in clusters of 2^(N H(Y|X)). */
export function ClusterFigure() {
  const { t } = useLocale()
  const [p, setP] = useState(0.03)
  const n = 8
  const { ref, width } = useWidth()
  const size = Math.min(width, 352)
  const cell = size / 16
  const clusterSize = Math.max(1, Math.round(2 ** (n * F(p))))
  const clusters = Math.floor(256 / clusterSize)
  const tones = ['var(--rate)', 'var(--peer)', 'var(--power)', 'var(--loss)']
  return (
    <Figure
      title={t(
        'Empaquetado de grupos de salida ($N=8$)',
        'Packing output clusters ($N=8$)',
      )}
      readouts={
        <>
          <Readout
            label={t('Espacio de salida', 'Output space')}
            value="256"
            unit="= 2⁸"
          />
          <Readout
            label={t(
              'Tamaño de grupo ($2^{8F(p)}$)',
              'Cluster size ($2^{8F(p)}$)',
            )}
            value={String(clusterSize)}
          />
          <Readout label={t('Grupos', 'Clusters')} value={String(clusters)} />
          <Readout
            label={t('Tasa ($\\log_2 M / 8$)', 'Rate ($\\log_2 M / 8$)')}
            value={fix(Math.log2(clusters) / n, 2)}
            unit={t('bits/uso', 'bits/use')}
          />
        </>
      }
      controls={
        <Slider
          label={t('Probabilidad de error $p$', 'Flip probability $p$')}
          value={p}
          min={0}
          max={0.5}
          step={0.01}
          format={(v) => fix(v)}
          onChange={setP}
        />
      }
      note={t(
        'Esquema para $N=8$: $\\frac{1}{N}\\log_2(\\text{tamaño de grupo})$ converge a $H(Y|X)$ cuando $N\\to\\infty$, y los grupos reales se reparten por $\\{0,1\\}^N$.',
        'Schematic for $N=8$: $\\frac{1}{N}\\log_2(\\text{cluster size})$ converges to $H(Y|X)$ as $N\\to\\infty$, and real clusters scatter across $\\{0,1\\}^N$.',
      )}
    >
      <div ref={ref}>
        <svg
          role="img"
          aria-label={t(
            `${clusters} grupos de ${clusterSize} palabras recibidas`,
            `${clusters} clusters of ${clusterSize} received words`,
          )}
          width={width}
          height={size}
          className="chart block max-w-full"
        >
          <g transform={`translate(${(width - size) / 2} 0)`}>
            {Array.from({ length: 256 }, (_, i) => {
              const row = Math.floor(i / 16)
              const column = row % 2 === 0 ? i % 16 : 15 - (i % 16)
              const cluster = Math.floor(i / clusterSize)
              const used = cluster < clusters
              return (
                <rect
                  key={i}
                  x={column * cell + 1}
                  y={row * cell + 1}
                  width={cell - 2}
                  height={cell - 2}
                  rx={2}
                  fill={used ? tones[cluster % 4] : 'var(--tint)'}
                  opacity={used && Math.floor(cluster / 4) % 2 === 1 ? 0.55 : 1}
                />
              )
            })}
          </g>
        </svg>
      </div>
    </Figure>
  )
}

const LENGTHS = [100, 1000, 10000] as const

export function BlockErrorFigure({ title }: { readonly title?: string }) {
  const { t } = useLocale()
  const [p, setP] = useState(0.05)
  const [rate, setRate] = useState(0.65)
  const [n, setN] = useState<'100' | '1000' | '10000'>('1000')
  const c = bscCapacity(p)
  const error = bestBlockError(p, Number(n), rate)
  const packets = simulateBlocks(error, 100, 17)
  const lost = packets.filter(Boolean).length
  return (
    <Figure
      title={
        title ??
        t(
          'Error de paquete al cruzar la capacidad',
          'Packet error across capacity',
        )
      }
      readouts={
        <>
          <Readout
            label={t('Error de paquete', 'Packet error')}
            value={prob(error)}
            tone="loss"
          />
          <Readout
            label={t('Paquetes perdidos', 'Lost packets')}
            value={`${lost}/100`}
          />
          <Readout
            label={t('Capacidad $C$', 'Capacity $C$')}
            value={fix(c, 3)}
            unit={t('bits/uso', 'bits/use')}
            tone="rate"
          />
          <Readout
            label={
              rate <= c
                ? t('Por debajo de la capacidad', 'Below capacity')
                : t('Por encima de la capacidad', 'Above capacity')
            }
            value={pct(Math.abs(1 - rate / c), 1)}
          />
        </>
      }
      controls={
        <>
          <Slider
            label={t('Tasa $R$', 'Rate $R$')}
            value={rate}
            min={0.05}
            max={1}
            step={0.005}
            format={(v) => `${fix(v, 3)} ${t('bits/uso', 'bits/use')}`}
            onChange={setRate}
          />
          <Slider
            label={t('Probabilidad de error $p$', 'Flip probability $p$')}
            value={p}
            min={0.005}
            max={0.25}
            step={0.005}
            format={(v) => fix(v, 3)}
            onChange={setP}
          />
          <Segmented
            label={t('Longitud de paquete $N$', 'Packet length $N$')}
            value={n}
            onChange={setN}
            options={[
              { id: '100', name: '100 bits' },
              { id: '1000', name: '1000 bits' },
              { id: '10000', name: '10 000 bits' },
            ]}
          />
        </>
      }
      note={t(
        'Aproximación normal para códigos óptimos de longitud finita en un BSC; la cuadrícula muestra 100 paquetes simulados.',
        'Normal approximation for optimal finite-length BSC codes; grid shows 100 simulated packets.',
      )}
    >
      <Chart
        title={t(
          'Probabilidad de error de paquete frente a la tasa para tres longitudes de paquete',
          'Packet error probability against rate for three packet lengths',
        )}
        height={300}
        x={{
          min: 0,
          max: 1,
          label: t('Tasa $R$, bits/uso', 'Rate $R$, bits/use'),
        }}
        y={{
          min: 0,
          max: 1,
          label: t('Prob. de error de paquete', 'Packet error probability'),
        }}
        readX={(v) => `R = ${fix(v, 3)}`}
        readY={prob}
        series={LENGTHS.map((length, i) => ({
          name: `${length === 10000 ? '10 000' : length} bits`,
          tone: (['peer', 'power', 'rate'] as const)[i] ?? 'rate',
          thin: String(length) !== n,
          dash: i === 0,
          points: curve((r) => bestBlockError(p, length, r), 0, 1, 401),
        }))}
        verticals={[
          { at: c, label: t('capacidad $C$', 'capacity $C$'), labelY: 0.06 },
        ]}
        marks={[{ x: rate, y: error, tone: 'loss' }]}
      />
      <div
        className="mt-3 grid grid-cols-[repeat(25,minmax(0,1fr))] gap-[3px]"
        role="img"
        aria-label={t(
          `${lost} de 100 paquetes simulados perdidos`,
          `${lost} of 100 simulated packets lost`,
        )}
      >
        {packets.map((bad, i) => (
          <span
            key={i}
            className={`grid aspect-square place-items-center rounded-[3px] text-[0.6rem] leading-none sm:text-[0.8rem] ${
              bad ? 'bg-loss text-sheet' : 'bg-rate-wash'
            }`}
          >
            {bad ? '×' : ''}
          </span>
        ))}
      </div>
    </Figure>
  )
}

export function ExponentFigure() {
  const { t } = useLocale()
  const [p, setP] = useState(0.05)
  const [share, setShare] = useState(0.8)
  const c = bscCapacity(p)
  const rate = share * c
  const e = randomCodingExponent(p, rate)
  const needed = e <= 0 ? Infinity : -Math.log2(1e-6) / e
  return (
    <Figure
      title={t(
        'Exponente de error de codificación aleatoria',
        'Random-coding error exponent',
      )}
      readouts={
        <>
          <Readout
            label={t('Exponente $E(R)$', 'Exponent $E(R)$')}
            value={fix(e, 4)}
            unit="bits"
            tone="rate"
          />
          <Readout
            label={t(
              'Longitud de bloque ($P_e \\le 10^{-6}$)',
              'Block length ($P_e \\le 10^{-6}$)',
            )}
            value={
              Number.isFinite(needed)
                ? String(Math.ceil(needed))
                : t('ninguna', 'none')
            }
            unit={Number.isFinite(needed) ? t('usos', 'uses') : ''}
          />
          <Readout
            label={t('Tasa $R$', 'Rate $R$')}
            value={fix(rate, 3)}
            unit={t('bits/uso', 'bits/use')}
          />
        </>
      }
      controls={
        <>
          <Slider
            label={t('Tasa ($R/C$)', 'Rate ($R/C$)')}
            value={share}
            min={0.1}
            max={1}
            step={0.01}
            format={(v) => pct(v)}
            onChange={setShare}
          />
          <Slider
            label={t('Probabilidad de error $p$', 'Flip probability $p$')}
            value={p}
            min={0.01}
            max={0.25}
            step={0.01}
            format={(v) => fix(v)}
            onChange={setP}
          />
        </>
      }
    >
      <Chart
        title={t(
          'Exponente de codificación aleatoria frente a la tasa',
          'Random coding exponent against rate',
        )}
        height={270}
        x={{
          min: 0,
          max: 1,
          label: t('Tasa $R$, bits/uso', 'Rate $R$, bits/use'),
        }}
        y={{
          min: 0,
          max: 0.8,
          label: t('Exponente $E(R)$, bits', 'Exponent $E(R)$, bits'),
        }}
        series={[
          {
            name: t('Exponente', 'Exponent'),
            tone: 'rate',
            area: true,
            points: curve((r) => randomCodingExponent(p, r), 0, c, 100),
          },
        ]}
        verticals={[{ at: c, label: t('capacidad', 'capacity') }]}
        marks={[{ x: rate, y: e, tone: 'rate' }]}
      />
    </Figure>
  )
}

export function FanoFigure() {
  const { t } = useLocale()
  const [c, setC] = useState(0.5)
  const [r, setR] = useState(0.8)
  const floor = fanoBitErrorFloor(r, c)
  return (
    <Figure
      title={t('Cota inferior de error de bit de Fano', 'Fano bit-error floor')}
      readouts={
        <>
          <Readout
            label={t('Cota inferior de BER', 'BER lower bound')}
            value={floor === 0 ? '0' : pct(floor, 2)}
            tone="loss"
          />
          <Readout
            label={t('Cota de equivocación', 'Equivocation bound')}
            value={fix(Math.max(0, 1 - c / r), 3)}
            unit={t('bits/bit info', 'bits/info bit')}
          />
        </>
      }
      controls={
        <>
          <Slider
            label={t('Tasa $R$', 'Rate $R$')}
            value={r}
            min={0.05}
            max={2}
            step={0.01}
            format={(v) => `${fix(v)} ${t('bits/uso', 'bits/use')}`}
            onChange={setR}
          />
          <Slider
            label={t('Capacidad $C$', 'Capacity $C$')}
            value={c}
            min={0.1}
            max={1}
            step={0.01}
            format={(v) => `${fix(v)} ${t('bits/uso', 'bits/use')}`}
            onChange={setC}
          />
        </>
      }
    >
      <Chart
        title={t(
          'Menor tasa de error de bit frente a la tasa',
          'Lowest bit error rate against rate',
        )}
        height={270}
        x={{
          min: 0,
          max: 2,
          label: t('Tasa $R$, bits/uso', 'Rate $R$, bits/use'),
        }}
        y={{
          min: 0,
          max: 0.5,
          label: t('Tasa de error de bit', 'Bit error rate'),
          format: (v) => pct(v),
        }}
        readY={(v) => pct(v, 2)}
        series={[
          {
            name: t('Cota de Fano', 'Fano floor'),
            tone: 'loss',
            points: curve((x) => fanoBitErrorFloor(x, c), 0, 2, 201),
          },
        ]}
        under={(s) => (
          <>
            <path
              d={`M${s.left} ${s.bottom}${curve(
                (x) => fanoBitErrorFloor(x, c),
                0,
                2,
                101,
              )
                .map(([x, y]) => `L${s.x(x)} ${s.y(y)}`)
                .join('')}L${s.right} ${s.bottom}Z`}
              fill="var(--loss-wash)"
            />
            <SvgText
              className="label"
              x={s.right - 10}
              y={s.bottom - 14}
              textAnchor="end"
            >
              {t('imposible', 'impossible')}
            </SvgText>
          </>
        )}
        verticals={[{ at: c, label: t('capacidad', 'capacity') }]}
        marks={[{ x: r, y: floor, tone: 'loss' }]}
      />
    </Figure>
  )
}
