import { useState } from 'react'
import { Chart } from '@/components/Chart.tsx'
import { Slider } from '@/components/controls.tsx'
import { Figure, Readout } from '@/components/Figure.tsx'
import { curve, type Point } from '@/components/scale.ts'
import { SvgText } from '@/components/SvgText.tsx'
import {
  awgn,
  awgnBandwidth,
  awgnReal,
  bpskHard,
  bpskSoft,
  minEbN0,
  qamMi,
  widebandLimit,
} from '@/domain/gaussian.ts'
import { fromDb, toDb } from '@/domain/math.ts'
import { fix, pct } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'

export function BandwidthFigure() {
  const { t } = useLocale()
  const [b, setB] = useState(2)
  const [power, setPower] = useState(5)
  const c = awgnBandwidth(power, b)
  const limit = widebandLimit(power)
  const doubledPower = awgnBandwidth(2 * power, b) / c - 1
  const doubledBand = awgnBandwidth(power, 2 * b) / c - 1
  const snr = power / b
  return (
    <Figure
      title={t(
        'Capacidad frente a ancho de banda a potencia fija',
        'Capacity vs. bandwidth at fixed power',
      )}
      readouts={
        <>
          <Readout
            label={t('Capacidad $C$', 'Capacity $C$')}
            value={fix(c, 2)}
            unit="Mbit/s"
            tone="rate"
          />
          <Readout label="SNR" value={fix(toDb(snr), 1)} unit="dB" />
          <Readout
            label={t('2× potencia', '2× power')}
            value={`+${pct(doubledPower)}`}
          />
          <Readout
            label={t('2× ancho de banda', '2× bandwidth')}
            value={`+${pct(doubledBand)}`}
          />
        </>
      }
      controls={
        <>
          <Slider
            label={t('Ancho de banda $B$', 'Bandwidth $B$')}
            value={b}
            min={0.1}
            max={20}
            step={0.1}
            format={(v) => `${fix(v, 1)} MHz`}
            onChange={setB}
          />
          <Slider
            label={t('$P/N_0$ recibido', 'Received $P/N_0$')}
            value={power}
            min={1}
            max={12}
            step={0.5}
            format={(v) => `${fix(v, 1)} MHz`}
            onChange={setPower}
          />
        </>
      }
    >
      <Chart
        title={t(
          'Capacidad frente al ancho de banda a potencia fija',
          'Capacity against bandwidth at fixed power',
        )}
        x={{
          min: 0,
          max: 20,
          label: t('Ancho de banda $B$, MHz', 'Bandwidth $B$, MHz'),
        }}
        y={{
          min: 0,
          max: 20,
          label: t('Capacidad, Mbit/s', 'Capacity, Mbit/s'),
        }}
        readX={(v) => `${fix(v, 1)} MHz`}
        series={[
          {
            name: t('Capacidad', 'Capacity'),
            tone: 'rate',
            area: true,
            points: curve((x) => awgnBandwidth(power, x), 0, 20, 201),
          },
        ]}
        horizontals={[{ at: limit, label: '$P / (N_0 ln 2)$' }]}
        marks={[{ x: b, y: c, tone: 'rate' }]}
      />
    </Figure>
  )
}

const LIMIT: ReadonlyArray<Point> = curve((eta) => eta, 0.02, 10, 300).map(
  ([eta]): Point => [toDb(minEbN0(eta)), eta],
)

export function EbN0Figure() {
  const { t } = useLocale()
  const [eta, setEta] = useState(2)
  const [eb, setEb] = useState(6)
  const need = toDb(minEbN0(eta))
  const ok = eb >= need
  return (
    <Figure
      title={t(
        '$E_b/N_0$ mínimo frente a eficiencia espectral',
        'Minimum $E_b/N_0$ vs. spectral efficiency',
      )}
      readouts={
        <>
          <Readout
            label={t('$E_b/N_0$ mínimo', 'Minimum $E_b/N_0$')}
            value={fix(need, 2)}
            unit="dB"
          />
          <Readout
            label={ok ? t('Margen', 'Margin') : t('Déficit', 'Shortfall')}
            value={fix(Math.abs(eb - need), 2)}
            unit="dB"
            tone={ok ? 'rate' : 'loss'}
          />
          <Readout
            label={t('Límite de Shannon', 'Shannon limit')}
            value="−1.59"
            unit="dB"
          />
        </>
      }
      controls={
        <>
          <Slider
            label={t(
              'Eficiencia espectral $\\eta$',
              'Spectral efficiency $\\eta$',
            )}
            value={eta}
            min={0.05}
            max={10}
            step={0.05}
            format={(v) => `${fix(v)} b/s/Hz`}
            onChange={setEta}
          />
          <Slider
            label={t('$E_b/N_0$ disponible', 'Available $E_b/N_0$')}
            value={eb}
            min={-3}
            max={22}
            step={0.1}
            format={(v) => `${fix(v, 1)} dB`}
            onChange={setEb}
          />
        </>
      }
    >
      <Chart
        title={t(
          'Región alcanzable de energía por bit y eficiencia espectral',
          'Achievable region of energy per bit and spectral efficiency',
        )}
        x={{
          min: -4,
          max: 22,
          label: '$E_b/N_0$, dB',
          ticks: [0, 5, 10, 15, 20],
        }}
        y={{
          min: 0.05,
          max: 10,
          log: true,
          label: t(
            'Eficiencia espectral $η$, b/s/Hz',
            'Spectral efficiency $η$, b/s/Hz',
          ),
          ticks: [0.1, 0.2, 0.5, 1, 2, 5, 10],
          format: (v) => String(v),
        }}
        readX={(v) => `${fix(v, 1)} dB`}
        parametric
        series={[{ name: t('Límite', 'Limit'), tone: 'ink', points: LIMIT }]}
        under={(s) => (
          <>
            <path
              d={`M${LIMIT.filter(([, y]) => y >= 0.05)
                .map(([x, y]) => `${s.x(x)} ${s.y(y)}`)
                .join('L')}L${s.right} ${s.top}L${s.right} ${s.bottom}Z`}
              fill="var(--rate-wash)"
            />
            <SvgText
              x={s.right - 14}
              y={s.bottom - 16}
              textAnchor="end"
              className="label"
            >
              {t('alcanzable', 'achievable')}
            </SvgText>
          </>
        )}
        verticals={[{ at: toDb(Math.LN2), tone: 'soft' }]}
        marks={[
          {
            x: eb,
            y: eta,
            tone: ok ? 'rate' : 'loss',
            label: t('tu enlace', 'your link'),
          },
        ]}
      />
    </Figure>
  )
}

const ORDERS = [4, 16, 64, 256] as const
const TONES = ['peer', 'power', 'rate', 'loss'] as const
const QAM = ORDERS.map((m) => curve((x) => qamMi(m, fromDb(x)), -5, 35, 61))

export function ConstellationFigure() {
  const { t } = useLocale()
  const [snrDb, setSnrDb] = useState(12)
  const snr = fromDb(snrDb)
  const rates = ORDERS.map((m) => qamMi(m, snr))
  const c = awgn(snr)
  const best = rates[3] ?? 0
  const loss = snrDb - toDb(2 ** best - 1)
  return (
    <Figure
      title={t('Información mutua de QAM', 'QAM mutual information')}
      readouts={
        <>
          <Readout
            label={t('Capacidad AWGN', 'AWGN capacity')}
            value={fix(c, 2)}
            unit={t('bits/uso', 'bits/use')}
          />
          {ORDERS.map((m, i) => (
            <Readout
              key={m}
              label={m === 4 ? 'QPSK' : `${m}-QAM`}
              value={fix(rates[i] ?? 0, 2)}
              unit={t('bits/uso', 'bits/use')}
              tone={TONES[i] ?? 'rate'}
            />
          ))}
          <Readout
            label={t('Brecha 256-QAM', '256-QAM gap')}
            value={fix(loss, 2)}
            unit="dB"
          />
        </>
      }
      controls={
        <Slider
          label="SNR"
          value={snrDb}
          min={-5}
          max={35}
          step={0.5}
          format={(v) => `${fix(v, 1)} dB`}
          onChange={setSnrDb}
        />
      }
    >
      <Chart
        title={t(
          'Información mutua de constelaciones QAM frente a SNR',
          'Mutual information of QAM constellations against SNR',
        )}
        height={350}
        x={{ min: -5, max: 35, label: 'SNR, dB' }}
        y={{
          min: 0,
          max: 12,
          label: t('Bits/uso complejo', 'Bits/complex use'),
        }}
        readX={(v) => `${fix(v, 1)} dB`}
        series={[
          {
            name: t('Capacidad', 'Capacity'),
            tone: 'ink',
            dash: true,
            points: curve((x) => awgn(fromDb(x)), -5, 35, 81),
          },
          ...ORDERS.map((m, i) => ({
            name: m === 4 ? 'QPSK' : `${m}-QAM`,
            tone: TONES[i] ?? ('rate' as const),
            points: QAM[i] ?? [],
          })),
        ]}
        verticals={[{ at: snrDb, tone: 'soft' }]}
      />
    </Figure>
  )
}

export function HardDecisionFigure() {
  const { t } = useLocale()
  const [snrDb, setSnrDb] = useState(-3)
  const snr = fromDb(snrDb)
  const soft = bpskSoft(snr)
  const hard = bpskHard(snr)
  return (
    <Figure
      title={t(
        'Decisión blanda frente a dura (BPSK)',
        'Soft vs. hard decisions (BPSK)',
      )}
      readouts={
        <>
          <Readout
            label={t('Receptor blando', 'Soft receiver')}
            value={fix(soft, 3)}
            unit={t('bits/uso', 'bits/use')}
            tone="rate"
          />
          <Readout
            label={t('Decisión dura', 'Hard decision')}
            value={fix(hard, 3)}
            unit={t('bits/uso', 'bits/use')}
            tone="loss"
          />
          <Readout
            label={t('Relación dura / blanda', 'Hard / soft ratio')}
            value={pct(hard / soft, 1)}
          />
        </>
      }
      controls={
        <Slider
          label={t('SNR por uso real', 'SNR per real use')}
          value={snrDb}
          min={-15}
          max={12}
          step={0.5}
          format={(v) => `${fix(v, 1)} dB`}
          onChange={setSnrDb}
        />
      }
    >
      <Chart
        title={t(
          'Tasas de señalización antipodal frente a SNR',
          'Rates of antipodal signalling against SNR',
        )}
        height={290}
        x={{ min: -15, max: 12, label: 'SNR, dB' }}
        y={{ min: 0, max: 2.1, label: t('Bits/uso real', 'Bits/real use') }}
        readX={(v) => `${fix(v, 1)} dB`}
        series={[
          {
            name: t('Capacidad AWGN', 'AWGN capacity'),
            tone: 'ink',
            dash: true,
            points: curve((x) => awgnReal(fromDb(x)), -15, 12, 55),
          },
          {
            name: t('BPSK, blanda', 'BPSK, soft'),
            tone: 'rate',
            points: curve((x) => bpskSoft(fromDb(x)), -15, 12, 55),
          },
          {
            name: t('BPSK, dura', 'BPSK, hard'),
            tone: 'loss',
            points: curve((x) => bpskHard(fromDb(x)), -15, 12, 55),
          },
        ]}
        marks={[
          { x: snrDb, y: soft, tone: 'rate' },
          { x: snrDb, y: hard, tone: 'loss' },
        ]}
      />
    </Figure>
  )
}
