import { useState } from 'react'
import { Bars } from '@/components/Bars.tsx'
import { Slider } from '@/components/controls.tsx'
import { Figure, Readout } from '@/components/Figure.tsx'
import {
  entropy,
  jointEntropies,
  maxEntropyWithMean,
  normalise,
} from '@/domain/entropy.ts'
import { useWidth } from '@/lib/use-width.ts'
import { fix } from '@/lib/format.ts'
import { SvgText } from '@/components/SvgText.tsx'

const NAMES = ['A', 'B', 'C', 'D'] as const

export function SymbolWeightsFigure() {
  const [weights, setWeights] = useState<ReadonlyArray<number>>([8, 4, 2, 2])
  const p = normalise(weights)
  const h = entropy(p)
  return (
    <Figure
      title="A source with four symbols"
      readouts={
        <>
          <Readout label="Entropy $H(X)$" value={fix(h, 3)} unit="bits" />
          <Readout
            label="Largest possible, $\log_2 4$"
            value="2.000"
            unit="bits"
          />
          <Readout
            label="Fixed-length waste"
            value={fix(2 - h, 3)}
            unit="bits per symbol"
          />
        </>
      }
      controls={NAMES.map((name, i) => (
        <Slider
          key={name}
          label={`Weight of ${name}`}
          value={weights[i] ?? 0}
          min={0}
          max={16}
          step={1}
          format={(v) => String(v)}
          onChange={(v) => {
            const next = weights.map((w, j) => (j === i ? v : w))
            if (next.some((w) => w > 0)) {
              setWeights(next)
            }
          }}
        />
      ))}
    >
      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-[0.92rem] text-soft">Probability</p>
          <Bars
            labelWidth="1.2rem"
            max={1}
            rows={NAMES.map((name, i) => ({
              label: name,
              segments: [{ value: p[i] ?? 0, tone: 'rate' }],
              value: fix(p[i] ?? 0, 3),
            }))}
          />
        </div>
        <div>
          <p className="mb-2 text-[0.92rem] text-soft">
            Bits learned when it appears
          </p>
          <Bars
            labelWidth="1.2rem"
            max={5}
            rows={NAMES.map((name, i) => {
              const pi = p[i] ?? 0
              const info = pi > 0 ? -Math.log2(pi) : 0
              return {
                label: name,
                segments: [{ value: info, tone: 'power' }],
                value: pi > 0 ? fix(info, 2) : 'never',
              }
            })}
          />
        </div>
      </div>
    </Figure>
  )
}

function EntropyBlocks({
  hx,
  hy,
  hxy,
  mi,
}: {
  readonly hx: number
  readonly hy: number
  readonly hxy: number
  readonly mi: number
}) {
  const { ref, width } = useWidth()
  const unit = (width - 4) / 2
  const rows = [
    {
      y: 22,
      name: '$H(X,Y)$',
      parts: [{ from: 0, size: hxy, tone: 'var(--soft)' }],
    },
    {
      y: 82,
      name: '$H(X)$',
      parts: [{ from: 0, size: hx, tone: 'var(--rate)' }],
    },
    {
      y: 142,
      name: '$H(Y)$',
      parts: [{ from: hxy - hy, size: hy, tone: 'var(--peer)' }],
    },
    {
      y: 202,
      name: '$H(X|Y)$, then $I(X;Y)$, then $H(Y|X)$',
      parts: [
        { from: 0, size: hx - mi, tone: 'var(--rate)' },
        { from: hx - mi, size: mi, tone: 'var(--power)' },
        { from: hx, size: hy - mi, tone: 'var(--peer)' },
      ],
    },
  ]
  return (
    <div ref={ref}>
      <svg
        role="img"
        aria-label="Entropies drawn as bars on a common scale of 0 to 2 bits"
        width={width}
        height={236}
        className="chart block max-w-full"
      >
        {rows.map((row) => (
          <g key={row.name}>
            <SvgText x={0} y={row.y - 7} className="label">
              {row.name}
            </SvgText>
            <rect
              x={0}
              y={row.y}
              width={2 * unit}
              height={26}
              fill="var(--tint)"
            />
            {row.parts.map((part) => (
              <rect
                key={part.tone}
                x={part.from * unit}
                y={row.y}
                width={Math.max(0, part.size * unit - 2)}
                height={26}
                rx={2}
                fill={part.tone}
              />
            ))}
          </g>
        ))}
        {[hxy - hy, hx].map((v, i) => (
          <line
            key={i}
            x1={v * unit - 1}
            x2={v * unit - 1}
            y1={82}
            y2={228}
            stroke="var(--ink)"
            strokeDasharray="3 4"
          />
        ))}
      </svg>
    </div>
  )
}

export function JointEntropyFigure() {
  const [px, setPx] = useState(0.5)
  const [a, setA] = useState(0.1)
  const [b, setB] = useState(0.8)
  const joint = [
    [(1 - px) * (1 - a), (1 - px) * a],
    [px * (1 - b), px * b],
  ]
  const e = jointEntropies(joint)
  return (
    <Figure
      title="Two binary variables share information"
      readouts={
        <>
          <Readout
            label="$H(X)$"
            value={fix(e.hx, 3)}
            unit="bits"
            tone="rate"
          />
          <Readout
            label="$H(Y)$"
            value={fix(e.hy, 3)}
            unit="bits"
            tone="peer"
          />
          <Readout label="$H(X,Y)$" value={fix(e.hxy, 3)} unit="bits" />
          <Readout
            label="Shared, $I(X;Y)$"
            value={fix(e.mi, 3)}
            unit="bits"
            tone="power"
          />
        </>
      }
      controls={
        <>
          <Slider
            label="$\Pr(X=1)$"
            value={px}
            min={0}
            max={1}
            step={0.01}
            format={(v) => fix(v)}
            onChange={setPx}
          />
          <Slider
            label="$\Pr(Y=1 \mid X=0)$"
            value={a}
            min={0}
            max={1}
            step={0.01}
            format={(v) => fix(v)}
            onChange={setA}
          />
          <Slider
            label="$\Pr(Y=1 \mid X=1)$"
            value={b}
            min={0}
            max={1}
            step={0.01}
            format={(v) => fix(v)}
            onChange={setB}
          />
        </>
      }
    >
      <EntropyBlocks hx={e.hx} hy={e.hy} hxy={e.hxy} mi={e.mi} />
    </Figure>
  )
}

const SCORES = [3, 2, 1, 0] as const

export function MaxEntropyFigure() {
  const [mu, setMu] = useState(2)
  const { beta, p } = maxEntropyWithMean(SCORES, mu)
  return (
    <Figure
      title="The least committed distribution with a given mean"
      readouts={
        <>
          <Readout label="Exponent $\beta$" value={fix(beta, 3)} />
          <Readout label="Entropy" value={fix(entropy(p), 3)} unit="bits" />
          <Readout label="Mean value" value={fix(mu, 2)} />
        </>
      }
      controls={
        <Slider
          label="Required mean $\mu$"
          value={mu}
          min={0.1}
          max={2.9}
          step={0.05}
          format={(v) => fix(v)}
          onChange={setMu}
        />
      }
    >
      <Bars
        max={1}
        labelWidth="4.6rem"
        rows={SCORES.map((z, i) => ({
          label: `$z = ${z}$`,
          segments: [{ value: p[i] ?? 0, tone: 'rate' }],
          value: fix(p[i] ?? 0, 3),
        }))}
      />
    </Figure>
  )
}
