import { ergodic, gammaInv, statePolicies } from '@/domain/fading.ts'
import { awgn } from '@/domain/gaussian.ts'
import { fromDb, toDb } from '@/domain/math.ts'
import { translator, type Locale } from '@/lib/locale-context.ts'
import type { Problem } from './problem-types.ts'
import { count, n, numeric } from './problems-capacity.ts'

const r = String.raw

export const PART_TWO: ReadonlyArray<Problem> = [
  {
    id: 'which-fading',
    title: {
      es: 'Clasificar un canal con desvanecimiento',
      en: 'Classifying a fading channel',
    },
    summary: {
      es: 'Tiempo de coherencia, ancho de banda de coherencia y régimen de desvanecimiento.',
      en: 'Coherence time, coherence bandwidth, and fading regime.',
    },
    lesson: '/fading',
    part: 2,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const kmh = choose([108, 54, 36, 72])
      const ghz = choose([2, 3, 1.5])
      const spread = choose([2, 1, 4])
      const band = choose([10, 20, 0.1])
      const packet = choose([1, 0.5])
      const doppler = ((kmh / 3.6) * ghz * 1e9) / 3e8
      const tc = 1000 / doppler
      const bc = 1000 / spread
      const selective = band * 1000 > bc
      const name = selective
        ? t('Lento y selectivo en frecuencia', 'Slow and frequency-selective')
        : t('Lento y plano', 'Slow and flat')
      const other = selective
        ? t('Lento y plano', 'Slow and flat')
        : t('Lento y selectivo en frecuencia', 'Slow and frequency-selective')
      return {
        statement: [
          t(
            r`Un coche que circula a ${String(kmh)} km/h recibe una señal de ${n(ghz)} GHz con una dispersión de retardo $T_d=${String(spread)}$ µs. El ancho de banda de la señal es ${n(band)} MHz y cada palabra código dura ${n(packet)} ms. Usa $T_c=1/f_D$, $B_c=1/T_d$ y $c=3\cdot10^8$ m/s.`,
            r`A car moving at ${String(kmh)} km/h receives a ${n(ghz)} GHz signal with delay spread $T_d=${String(spread)}$ µs. Signal bandwidth is ${n(band)} MHz and each codeword lasts ${n(packet)} ms. Use $T_c=1/f_D$, $B_c=1/T_d$, and $c=3\cdot10^8$ m/s.`,
          ),
        ],
        parts: [
          {
            ask: t(
              '¿Cuál es el tiempo de coherencia $T_c$?',
              'What is the coherence time $T_c$?',
            ),
            answer: numeric(tc, 'ms', 2),
            hint: t(
              r`Calcula $f_D=v f_c/c$ con $v$ en m/s.`,
              r`Compute $f_D=v f_c/c$ with $v$ in m/s.`,
            ),
            solution: [
              {
                say: t(
                  r`Pasa la velocidad a ${n(kmh / 3.6)} m/s y calcula el desplazamiento Doppler:`,
                  r`Convert speed to ${n(kmh / 3.6)} m/s and compute Doppler shift:`,
                ),
                tex: r`f_D=\frac{${n(kmh / 3.6)}\cdot${n(ghz)}\cdot10^9}{3\cdot10^8}=${n(doppler)}\ \text{Hz},\qquad T_c=${n(tc, 2)}\ \text{ms}`,
              },
            ],
          },
          {
            ask: t(
              '¿Cuál es el ancho de banda de coherencia $B_c$?',
              'What is the coherence bandwidth $B_c$?',
            ),
            answer: numeric(bc, 'kHz', 0),
            hint: t(
              'Toma la inversa de la dispersión de retardo.',
              'Take the reciprocal of the delay spread.',
            ),
            solution: [
              {
                say: t(
                  'Invierte la dispersión de retardo:',
                  'Invert the delay spread:',
                ),
                tex: r`B_c=\frac{1}{${String(spread)}\ \mu\text{s}}=${n(bc, 0)}\ \text{kHz}`,
              },
            ],
          },
          {
            ask: t(
              '¿Qué régimen de desvanecimiento describe este enlace?',
              'Which fading regime describes this link?',
            ),
            answer: {
              kind: 'choice',
              options: [
                {
                  text: name,
                  right: true,
                  reply: t(
                    r`La duración de la palabra código (${n(packet)} ms) es menor que $T_c$, y el ancho de banda (${n(band)} MHz) es ${selective ? 'mayor' : 'menor'} que $B_c$.`,
                    r`Codeword duration (${n(packet)} ms) is shorter than $T_c$, and bandwidth (${n(band)} MHz) is ${selective ? 'wider' : 'narrower'} than $B_c$.`,
                  ),
                },
                {
                  text: other,
                  reply: t(
                    'Comprueba de nuevo cómo se compara el ancho de banda de la señal con $B_c$.',
                    'Re-check how the signal bandwidth compares to $B_c$.',
                  ),
                },
                {
                  text: t(
                    'Desvanecimiento rápido, porque el coche va deprisa',
                    'Fast fading, because the car is moving quickly',
                  ),
                  reply: t(
                    r`El régimen rápido o lento compara la duración de la palabra código con $T_c$. Aquí la palabra código termina antes de que cambie el canal.`,
                    r`Fast vs. slow compares codeword duration to $T_c$. Here the codeword finishes before the channel changes.`,
                  ),
                },
              ],
            },
            hint: t(
              'Compara la duración de la palabra código con $T_c$ y el ancho de banda de la señal con $B_c$.',
              'Compare codeword duration with $T_c$ and signal bandwidth with $B_c$.',
            ),
            solution: [
              {
                say: t(
                  r`${n(packet)} ms $<$ ${n(tc, 2)} ms (lento), y ${n(band * 1000, 0)} kHz ${selective ? '$>$' : '$<$'} ${n(bc, 0)} kHz (${selective ? 'selectivo en frecuencia' : 'plano'}).`,
                  r`${n(packet)} ms $<$ ${n(tc, 2)} ms (slow), and ${n(band * 1000, 0)} kHz ${selective ? '$>$' : '$<$'} ${n(bc, 0)} kHz (${selective ? 'frequency-selective' : 'flat'}).`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'blocked-antennas',
    title: {
      es: 'Dos antenas con bloqueo intermitente',
      en: 'Two intermittently blocked antennas',
    },
    summary: {
      es: 'Probabilidad de corte, caudal con retransmisión y capacidad ergódica.',
      en: 'Outage probability, retransmission throughput, and ergodic capacity.',
    },
    lesson: '/fading',
    part: 2,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const q = choose([0.8, 0.9, 0.7])
      const snr = choose([3, 7, 1, 15])
      const r1 = awgn(snr)
      const r2 = awgn(2 * snr)
      const some = 1 - (1 - q) ** 2
      const t1 = some * r1
      const t2 = q * q * r2
      const best = Math.max(t1, t2)
      const erg = 2 * q * (1 - q) * r1 + q * q * r2
      return {
        statement: [
          t(
            r`Un receptor MRC con dos antenas ve cada antena despejada de forma independiente ($|h|^2=1$) con probabilidad ${n(q)} o bloqueada ($|h|^2=0$) durante un paquete. La SNR por antena despejada es ${String(snr)} (lineal) y el transmisor no dispone de CSIT.`,
            r`A two-antenna MRC receiver sees each antenna independently clear ($|h|^2=1$) with probability ${n(q)} or blocked ($|h|^2=0$) during a packet. The SNR per clear antenna is ${String(snr)} (linear), and the transmitter has no CSIT.`,
          ),
        ],
        parts: [
          {
            ask: t(
              r`A una tasa $R=\log_2(1+${String(snr)})$ b/s/Hz, ¿cuál es la probabilidad de corte?`,
              r`At rate $R=\log_2(1+${String(snr)})$ b/s/Hz, what is the outage probability?`,
            ),
            answer: numeric(1 - some, '', 3),
            hint: t(
              'Basta una antena despejada para sostener esta tasa.',
              'One clear antenna suffices to support this rate.',
            ),
            solution: [
              {
                say: t(
                  'Solo hay corte si ambas antenas están bloqueadas:',
                  'Outage occurs only if both antennas are blocked:',
                ),
                tex: r`P_{\text{out}}=(1-${n(q)})^2=${n(1 - some, 4)}`,
              },
            ],
          },
          {
            ask: t(
              'Con retransmisión de paquetes perdidos, ¿cuál es el mejor caudal medio entre las dos tasas candidatas?',
              'With retransmission of lost packets, what is the best average throughput across the two candidate rates?',
            ),
            answer: numeric(best, 'b/s/Hz'),
            hint: t(
              r`Compara $\log_2(1+\gamma)$ y $\log_2(1+2\gamma)$, cada una multiplicada por su probabilidad de éxito.`,
              r`Compare $\log_2(1+\gamma)$ and $\log_2(1+2\gamma)$, each multiplied by its success probability.`,
            ),
            solution: [
              {
                say: t(
                  'Apuntando a una antena despejada:',
                  'Targeting one clear antenna:',
                ),
                tex: r`${n(some, 4)}\cdot\log_2(${String(1 + snr)})=${n(t1)}`,
              },
              {
                say: t(
                  'Apuntando a las dos antenas despejadas:',
                  'Targeting both clear antennas:',
                ),
                tex: r`${n(q)}^2\cdot\log_2(${String(1 + 2 * snr)})=${n(t2)}`,
              },
              {
                say: t(
                  `La tasa ${t1 >= t2 ? 'menor' : 'mayor'} consigue el mayor caudal.`,
                  `The ${t1 >= t2 ? 'lower' : 'higher'} rate achieves the larger throughput.`,
                ),
              },
            ],
          },
          {
            ask: t(
              'Si una sola palabra código abarca muchos paquetes independientes, ¿qué tasa es alcanzable de forma fiable?',
              'If a single codeword spans many independent packets, what rate is reliably achievable?',
            ),
            answer: numeric(erg, 'b/s/Hz'),
            hint: t(
              r`Promedia $\log_2(1+\gamma\beta)$ sobre los tres estados de energía (0, 1 y 2).`,
              r`Average $\log_2(1+\gamma\beta)$ over the three energy states (0, 1, 2).`,
            ),
            solution: [
              {
                say: t(
                  'Calcula la capacidad ergódica:',
                  'Compute the ergodic capacity:',
                ),
                tex: r`2\cdot${n(q)}\cdot${n(1 - q)}\cdot${n(r1)}+${n(q * q)}\cdot${n(r2)}=${n(erg)}`,
              },
              {
                say: t(
                  'Codificar a lo largo de paquetes independientes logra un caudal medio mayor que cualquier estrategia de retransmisión, a costa de retardo de codificación.',
                  'Coding across independent packets achieves higher average throughput than either retransmission strategy, at the cost of coding delay.',
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'outage-budget',
    title: {
      es: 'Presupuesto de SNR para un corte objetivo',
      en: 'SNR budget for a target outage',
    },
    summary: {
      es: 'Dimensionado de un enlace Rayleigh lento con 1 antena, MRC de 2 ramas y Alamouti.',
      en: 'Sizing a slow Rayleigh link with 1 antenna, 2-branch MRC, and Alamouti.',
    },
    lesson: '/diversity',
    part: 2,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const rate = choose([2, 1, 3])
      const eps = choose([0.01, 0.001, 0.005])
      const need = 2 ** rate - 1
      const one = need / gammaInv(eps, 1)
      const two = need / Math.sqrt(2 * eps)
      return {
        statement: [
          t(
            r`Un enlace de control transmite a $R=${String(rate)}$ b/s/Hz sobre un canal con desvanecimiento Rayleigh lento y plano con energía media unitaria, sin CSIT. La probabilidad de corte no puede superar el ${n(100 * eps, 2)}%.`,
            r`A control link sends at $R=${String(rate)}$ b/s/Hz over slow, flat unit-mean Rayleigh fading without CSIT. Outage probability must not exceed ${n(100 * eps, 2)}%.`,
          ),
        ],
        parts: [
          {
            ask: t(
              '¿Qué SNR media se necesita con una antena receptora?',
              'What mean SNR is required with one receive antenna?',
            ),
            answer: numeric(toDb(one), 'dB', 1),
            hint: t(
              r`Resuelve $1-e^{-x}=\varepsilon$ con $x=(2^R-1)/\gamma$.`,
              r`Solve $1-e^{-x}=\varepsilon$ with $x=(2^R-1)/\gamma$.`,
            ),
            solution: [
              {
                say: t(
                  r`Despeja $\gamma$ (próximo a $(2^R-1)/\varepsilon$ para $\varepsilon$ pequeño):`,
                  r`Solve for $\gamma$ (close to $(2^R-1)/\varepsilon$ at small $\varepsilon$):`,
                ),
                tex: r`\gamma=\frac{2^{${String(rate)}}-1}{-\ln(1-${n(eps, 4)})}=${n(one, 0)}=${n(toDb(one), 1)}\ \text{dB}`,
              },
            ],
          },
          {
            ask: t(
              r`¿Qué SNR media se necesita con dos antenas receptoras y MRC? (Usa $P_{\text{out}}\approx x^2/2$.)`,
              r`What mean SNR is required with two receive antennas and MRC? (Use $P_{\text{out}}\approx x^2/2$.)`,
            ),
            answer: numeric(toDb(two), 'dB', 1),
            hint: t(
              r`Fija $x=\sqrt{2\varepsilon}$.`,
              r`Set $x=\sqrt{2\varepsilon}$.`,
            ),
            solution: [
              {
                say: t(
                  'Invierte la aproximación de corte MRC a alta SNR:',
                  'Invert the high-SNR MRC outage approximation:',
                ),
                tex: r`\gamma=\frac{2^{${String(rate)}}-1}{\sqrt{2\cdot${n(eps, 4)}}}=${n(two, 1)}=${n(toDb(two), 1)}\ \text{dB}`,
              },
            ],
          },
          {
            ask: t(
              'Con dos antenas transmisoras y codificación Alamouti, ¿cuántos dB adicionales hacen falta respecto al MRC en recepción con 2 antenas?',
              'With two transmit antennas using Alamouti coding, how many extra dB are required compared to 2-antenna receive MRC?',
            ),
            answer: numeric(toDb(2), 'dB', 1),
            hint: t(
              'Alamouti mantiene orden de diversidad 2 mientras reparte la potencia entre ambas antenas.',
              'Alamouti keeps diversity order 2 while splitting power across both antennas.',
            ),
            solution: [
              {
                say: t(
                  r`La energía efectiva es $\frac12\|\mathbf h\|^2$, lo que exige el doble de SNR (3 dB más) con la misma pendiente de corte.`,
                  r`Effective energy is $\frac12\|\mathbf h\|^2$, requiring twice the SNR (3 dB more) with the same outage slope.`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'two-masts',
    title: {
      es: 'Cuatro formas de usar dos antenas transmisoras',
      en: 'Four ways to use two transmit antennas',
    },
    summary: {
      es: 'Conformación de haz MRT, Alamouti, repetición ingenua y selección con 1 bit.',
      en: 'MRT beamforming, Alamouti, naive repetition, and 1-bit selection.',
    },
    lesson: '/diversity',
    part: 2,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const [a, b] = choose([
        [1, 0.5],
        [1.2, 0.6],
        [0.9, 0.3],
        [0.8, 0.8],
      ])
      const snr = choose([10, 5, 20])
      const g1 = a * a
      const g2 = b * b
      return {
        statement: [
          t(
            r`Dos antenas transmisoras llegan a una antena receptora con ganancias $|h_1|=${n(a)}$ y $|h_2|=${n(b)}$ desfasadas 180°. La relación entre potencia total transmitida y ruido es ${String(snr)} (lineal).`,
            r`Two transmit antennas reach one receive antenna with gains $|h_1|=${n(a)}$ and $|h_2|=${n(b)}$ that are 180° out of phase. Total transmit power over noise is ${String(snr)} (linear).`,
          ),
        ],
        parts: [
          {
            ask: t(
              'Con CSIT completo, ¿cuál es la tasa máxima?',
              'With full CSIT, what is the maximum rate?',
            ),
            answer: numeric(awgn(snr * (g1 + g2)), 'b/s/Hz'),
            hint: t(
              r`La transmisión de razón máxima consigue una energía efectiva $\|\mathbf h\|^2$.`,
              r`Maximal ratio transmission achieves effective energy $\|\mathbf h\|^2$.`,
            ),
            solution: [
              {
                say: t(
                  'MRT alinea en fase ambos trayectos:',
                  'MRT aligns both paths in phase:',
                ),
                tex: r`\log_2\!\big(1+${String(snr)}\cdot(${n(g1)}+${n(g2)})\big)=${n(awgn(snr * (g1 + g2)))}`,
              },
            ],
          },
          {
            ask: t(
              'Sin CSIT y usando codificación Alamouti, ¿qué tasa soporta este canal?',
              'Without CSIT using Alamouti coding, what rate does this channel support?',
            ),
            answer: numeric(awgn((snr * (g1 + g2)) / 2), 'b/s/Hz'),
            hint: t(
              'La energía efectiva es la mitad que con MRT.',
              'Effective energy is half of MRT.',
            ),
            solution: [
              {
                say: t(
                  r`Alamouti da $\SNR=\frac12\|\mathbf h\|^2\gamma$:`,
                  r`Alamouti yields $\SNR=\frac12\|\mathbf h\|^2\gamma$:`,
                ),
                tex: r`\log_2\!\big(1+${String(snr)}\cdot${n((g1 + g2) / 2)}\big)=${n(awgn((snr * (g1 + g2)) / 2))}`,
              },
            ],
          },
          {
            ask: t(
              'Si ambas antenas transmiten la misma señal con la mitad de potencia cada una, ¿qué tasa queda?',
              'If both antennas transmit the identical signal with half the power each, what rate remains?',
            ),
            answer: numeric(awgn((snr * (a - b) ** 2) / 2), 'b/s/Hz'),
            hint: t(
              'Al estar en oposición de fase, las amplitudes se restan.',
              'Opposite phases cause amplitudes to subtract.',
            ),
            solution: [
              {
                say: t(
                  r`El receptor ve $(h_1+h_2)/\sqrt 2$, y el desfase de 180° cancela las amplitudes:`,
                  r`The receiver sees $(h_1+h_2)/\sqrt 2$, and the 180° phase cancels the amplitudes:`,
                ),
                tex: r`\log_2\!\left(1+\frac{${String(snr)}}{2}(${n(a)}-${n(b)})^2\right)=${n(awgn((snr * (a - b) ** 2) / 2))}`,
              },
              {
                say: t(
                  'Las antenas transmisoras sin coordinación no aportan diversidad y pueden cancelarse de forma destructiva.',
                  'Uncoordinated transmit antennas provide no diversity and can cancel destructively.',
                ),
              },
            ],
          },
          {
            ask: t(
              'Con 1 bit de realimentación que indica la antena más fuerte, ¿qué tasa se obtiene transmitiendo solo por ella?',
              'With 1 bit of feedback naming the stronger antenna, what rate does transmitting on that antenna alone give?',
            ),
            answer: numeric(awgn(snr * Math.max(g1, g2)), 'b/s/Hz'),
            hint: t(
              r`Asigna toda la potencia a $\max(|h_1|^2,|h_2|^2)$.`,
              r`Put full power on $\max(|h_1|^2,|h_2|^2)$.`,
            ),
            solution: [
              {
                say: t(
                  'La selección en transmisión da:',
                  'Transmit selection gives:',
                ),
                tex: r`\log_2(1+${String(snr)}\cdot${n(Math.max(g1, g2))})=${n(awgn(snr * Math.max(g1, g2)))}`,
              },
              {
                say: t(
                  r`Como $\max(|h_1|^2,|h_2|^2)\ge\frac12\|\mathbf h\|^2$, la selección siempre iguala o supera a Alamouti.`,
                  r`Because $\max(|h_1|^2,|h_2|^2)\ge\frac12\|\mathbf h\|^2$, selection always matches or beats Alamouti.`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'constant-power',
    title: {
      es: 'Inversión de canal con K antenas receptoras',
      en: 'Channel inversion with K receive antennas',
    },
    summary: {
      es: 'Capacidad de corte nulo y tamaño de la agrupación para limitar la pérdida de potencia.',
      en: 'Zero-outage capacity and the array size needed to limit power loss.',
    },
    lesson: '/diversity',
    part: 2,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const k = choose([4, 3, 5, 6])
      const snrDb = choose([10, 5, 13])
      const snr = fromDb(snrDb)
      const limit = choose([0.5, 0.25, 1])
      const ratio = fromDb(limit)
      const antennas = Math.ceil(ratio / (ratio - 1) - 1e-9)
      return {
        statement: [
          t(
            r`Una estación base con ${String(k)} antenas receptoras y MRC indica a un móvil que invierta el canal para mantener constante la SNR recibida. Las ramas son Rayleigh i.i.d. con energía media unitaria, y la potencia media transmitida del móvil proporciona ${String(snrDb)} dB de SNR por antena.`,
            r`A base station with ${String(k)} receive antennas and MRC instructs a phone to invert the channel so received SNR stays constant. Branches are i.i.d. unit-mean Rayleigh, and the phone's mean transmit power gives ${String(snrDb)} dB SNR per antenna.`,
          ),
        ],
        parts: [
          {
            ask: t(
              '¿Qué tasa constante con corte nulo puede sostener el móvil?',
              'What constant zero-outage rate can the phone sustain?',
            ),
            answer: numeric(awgn((k - 1) * snr), 'b/s/Hz'),
            hint: t(
              r`Para $K$ ramas Rayleigh, $\E[1/\beta]=\frac1{K-1}$.`,
              r`For $K$ Rayleigh branches, $\E[1/\beta]=\frac1{K-1}$.`,
            ),
            solution: [
              {
                say: t(
                  'La inversión de canal produce un canal AWGN con $K-1$ ramas efectivas:',
                  'Channel inversion yields an AWGN channel with $K-1$ effective branches:',
                ),
                tex: r`\log_2\!\big(1+${String(k - 1)}\cdot${n(snr, 2)}\big)=${n(awgn((k - 1) * snr))}`,
              },
            ],
          },
          {
            ask: t(
              '¿Cuántos dB pierde la inversión frente a una agrupación de $K$ antenas sin desvanecimiento?',
              'How many dB does inversion lose relative to a non-fading $K$-antenna array?',
            ),
            answer: numeric(toDb(k / (k - 1)), 'dB', 2),
            hint: t(
              r`Compara las ganancias efectivas de agrupación $K-1$ y $K$.`,
              r`Compare effective array gains $K-1$ and $K$.`,
            ),
            solution: [
              {
                say: t(
                  'Calcula la relación de SNR en dB:',
                  'Compute the SNR ratio in dB:',
                ),
                tex: r`10\log_{10}\frac{${String(k)}}{${String(k - 1)}}=${n(toDb(k / (k - 1)), 2)}\ \text{dB}`,
              },
            ],
          },
          {
            ask: t(
              `¿Cuántas antenas mantienen esa penalización por inversión en ${n(limit)} dB o menos?`,
              `How many antennas keep that inversion penalty within ${n(limit)} dB?`,
            ),
            answer: count(antennas, t('antenas', 'antennas')),
            hint: t(
              r`Resuelve $\frac{K}{K-1}\le10^{${n(limit / 10, 4)}}$ y redondea hacia arriba.`,
              r`Solve $\frac{K}{K-1}\le10^{${n(limit / 10, 4)}}$ and round up.`,
            ),
            solution: [
              {
                say: t(
                  r`Sea $\rho=10^{${n(limit / 10, 4)}}=${n(ratio, 4)}$:`,
                  r`Let $\rho=10^{${n(limit / 10, 4)}}=${n(ratio, 4)}$:`,
                ),
                tex: r`K\ge\frac{\rho}{\rho-1}=${n(ratio / (ratio - 1), 2)}\;\Rightarrow\;K=${String(antennas)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Qué ocurre con la capacidad de corte nulo cuando $K=1$?',
              'What happens to zero-outage capacity when $K=1$?',
            ),
            answer: {
              kind: 'choice',
              options: [
                {
                  text: t('Cae a cero.', 'It drops to zero.'),
                  right: true,
                  reply: t(
                    r`$\E[1/\beta]=\int_0^\infty\frac{e^{-\beta}}{\beta}\,d\beta$ diverge: invertir desvanecimientos Rayleigh con una sola antena exige potencia media infinita.`,
                    r`$\E[1/\beta]=\int_0^\infty\frac{e^{-\beta}}{\beta}\,d\beta$ diverges: inverting single-antenna Rayleigh fades requires infinite average power.`,
                  ),
                },
                {
                  text: t('Pierde 3 dB.', 'It loses 3 dB.'),
                  reply: t(
                    'La penalización de 3 dB aparece en $K=2$. Con una antena, invertir el canal requiere potencia media infinita.',
                    'The 3 dB penalty occurs at $K=2$. With one antenna, inversion requires infinite average power.',
                  ),
                },
              ],
            },
            hint: t(
              r`Evalúa la fórmula en $K=1$.`,
              r`Evaluate the formula at $K=1$.`,
            ),
            solution: [
              {
                say: t(
                  r`En $K=1$, $\log_2(1+(K-1)\gamma)=0$.`,
                  r`At $K=1$, $\log_2(1+(K-1)\gamma)=0$.`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'good-or-poor',
    title: {
      es: 'Políticas de potencia en un canal de dos estados',
      en: 'Power policies on a two-state channel',
    },
    summary: {
      es: 'Potencia constante, inversión de canal y llenado de agua en el tiempo.',
      en: 'Constant power, channel inversion, and water-filling over time.',
    },
    lesson: '/fast-fading',
    part: 2,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const good = choose([0.5, 0.6, 0.75])
      const weak = choose([0.25, 0.2, 0.1])
      const snr = choose([1, 2, 1.5])
      const p = statePolicies(
        [
          { gain: 1, prob: good },
          { gain: weak, prob: 1 - good },
        ],
        snr,
      )
      const threshold = good * (1 / weak - 1)
      const silent = (p.powers[1] ?? 0) <= 0
      return {
        statement: [
          t(
            r`Un canal con desvanecimiento rápido está en estado bueno ($|h|^2=1$) con probabilidad ${n(good)} y en estado malo ($|h|^2=${n(weak)}$) el resto del tiempo. Ambos extremos conocen el estado y la SNR media de transmisión es ${n(snr)} (lineal).`,
            r`A fast-fading channel is good ($|h|^2=1$) with probability ${n(good)} and poor ($|h|^2=${n(weak)}$) otherwise. Both ends know the state, and the mean transmit SNR is ${n(snr)} (linear).`,
          ),
        ],
        parts: [
          {
            ask: t(
              '¿Qué tasa consigue la potencia constante?',
              'What rate does constant power achieve?',
            ),
            answer: numeric(p.noCsit, 'b/s/Hz'),
            hint: t(
              'Promedia la tasa instantánea en ambos estados.',
              'Average the instantaneous rate across both states.',
            ),
            solution: [
              {
                say: t(
                  'Evalúa la capacidad ergódica:',
                  'Evaluate the ergodic capacity:',
                ),
                tex: r`${n(good)}\log_2(1+${n(snr)})+${n(1 - good)}\log_2(1+${n(weak * snr, 4)})=${n(p.noCsit)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Qué tasa consigue la inversión de canal?',
              'What rate does channel inversion achieve?',
            ),
            answer: numeric(p.inversion, 'b/s/Hz'),
            hint: t(
              r`Usa $\log_2\big(1+\gamma/\E[1/\beta]\big)$.`,
              r`Use $\log_2\big(1+\gamma/\E[1/\beta]\big)$.`,
            ),
            solution: [
              {
                say: t('Calcula $\\E[1/\\beta]$:', 'Compute $\\E[1/\\beta]$:'),
                tex: r`\E[1/\beta]=${n(good)}+\frac{${n(1 - good)}}{${n(weak)}}=${n(good + (1 - good) / weak)}`,
              },
              {
                say: t(
                  'Sustituye en la fórmula de inversión:',
                  'Substitute into the inversion formula:',
                ),
                tex: r`\log_2\!\left(1+\frac{${n(snr)}}{${n(good + (1 - good) / weak)}}\right)=${n(p.inversion)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Qué tasa consigue el llenado de agua?',
              'What rate does water-filling achieve?',
            ),
            answer: numeric(p.waterfilling, 'b/s/Hz'),
            hint: t(
              'Comprueba si asignar toda la potencia al estado bueno eleva el nivel del agua por encima del suelo del estado malo $1/|h_{\\text{malo}}|^2$.',
              'Check whether putting all power in the good state raises the water level above the poor-state floor $1/|h_{\\text{poor}}|^2$.',
            ),
            solution: [
              silent
                ? {
                    say: t(
                      r`Asignar toda la potencia al estado bueno da una SNR $${n(snr)}/${n(good)}=${n(snr / good)}$ y un nivel de agua ${n(p.level)}, igual o inferior al suelo del estado malo ${n(1 / weak)}. El estado malo permanece en silencio:`,
                      r`Allocating all power to the good state gives SNR $${n(snr)}/${n(good)}=${n(snr / good)}$ and water level ${n(p.level)}, which is at or below the poor floor ${n(1 / weak)}. The poor state stays silent:`,
                    ),
                    tex: r`${n(good)}\log_2(1+${n(snr / good)})=${n(p.waterfilling)}`,
                  }
                : {
                    say: t(
                      r`Ambos estados están activos con nivel de agua $\nu=${n(snr)}+${n(good)}+\frac{${n(1 - good)}}{${n(weak)}}=${n(p.level)}$:`,
                      r`Both states are active with water level $\nu=${n(snr)}+${n(good)}+\frac{${n(1 - good)}}{${n(weak)}}=${n(p.level)}$:`,
                    ),
                    tex: r`${n(good)}\log_2${n(p.level)}+${n(1 - good)}\log_2(${n(weak)}\cdot${n(p.level)})=${n(p.waterfilling)}`,
                  },
            ],
          },
          {
            ask: t(
              '¿Por encima de qué SNR media empieza el llenado de agua a asignar potencia al estado malo?',
              'Above what mean SNR does water-filling begin allocating power to the poor state?',
            ),
            answer: numeric(threshold, ''),
            hint: t(
              'Halla la SNR media a la que el nivel de agua alcanza el suelo del estado malo.',
              'Find the mean SNR where the water level reaches the poor-state floor.',
            ),
            solution: [
              {
                say: t(
                  r`En $\nu=${n(1 / weak)}$, el estado bueno usa potencia $${n(1 / weak)}-1$ durante una fracción ${n(good)} del tiempo:`,
                  r`At $\nu=${n(1 / weak)}$, the good state uses power $${n(1 / weak)}-1$ during fraction ${n(good)} of the time:`,
                ),
                tex: r`${n(good)}\cdot(${n(1 / weak)}-1)=${n(threshold)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'fading-tax',
    title: {
      es: 'Pérdida ergódica por desvanecimiento a alta SNR',
      en: 'High-SNR ergodic fading loss',
    },
    summary: {
      es: 'Pérdida asintótica en Rayleigh y cotas ergódicas con varias antenas.',
      en: 'Asymptotic Rayleigh loss and multi-antenna ergodic bounds.',
    },
    lesson: '/fast-fading',
    part: 2,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const snrDb = choose([30, 27, 33])
      const k = choose([4, 3, 6])
      const snr = fromDb(snrDb)
      const approx = Math.log2(snr) - 0.8327
      return {
        statement: [
          t(
            r`Una palabra código larga abarca muchos desvanecimientos Rayleigh i.i.d. con energía media unitaria a una SNR media de ${String(snrDb)} dB por antena sin CSIT. Usa $\E[\log_2\beta]=-0.833$ para una sola rama Rayleigh.`,
            r`A long codeword spans many i.i.d. unit-mean Rayleigh fades at mean SNR ${String(snrDb)} dB per antenna without CSIT. Use $\E[\log_2\beta]=-0.833$ for a single Rayleigh branch.`,
          ),
        ],
        parts: [
          {
            ask: t(
              'Estima la capacidad ergódica con una sola antena.',
              'Estimate the single-antenna ergodic capacity.',
            ),
            answer: numeric(approx, 'b/s/Hz', 2),
            hint: t(
              r`A alta SNR, $\log_2(1+\gamma\beta)\approx\log_2\gamma+\log_2\beta$.`,
              r`At high SNR, $\log_2(1+\gamma\beta)\approx\log_2\gamma+\log_2\beta$.`,
            ),
            solution: [
              {
                say: t(
                  'Aplica la aproximación a alta SNR:',
                  'Apply the high-SNR approximation:',
                ),
                tex: r`C\approx\log_2${n(snr, 0)}-0.833=${n(approx, 2)}`,
              },
              {
                say: t(
                  r`La integración numérica exacta da ${n(ergodic(snr), 2)} b/s/Hz.`,
                  r`Exact numerical integration gives ${n(ergodic(snr), 2)} b/s/Hz.`,
                ),
              },
            ],
          },
          {
            ask: t(
              '¿Cuántos dB de potencia extra compensan esa pérdida por desvanecimiento?',
              'How many dB of extra power offset that fading loss?',
            ),
            answer: numeric(toDb(2 ** 0.8327), 'dB', 1),
            hint: t(
              'A alta SNR, cada 1 b/s/Hz equivale a 3 dB (un factor de 2 en potencia).',
              'Each 1 b/s/Hz at high SNR corresponds to 3 dB (a factor of 2 in power).',
            ),
            solution: [
              {
                say: t(
                  'Convierte 0.833 bits en dB:',
                  'Convert 0.833 bits into dB:',
                ),
                tex: r`10\log_{10}2^{0.833}=2.5\ \text{dB}`,
              },
            ],
          },
          {
            ask: t(
              `Con ${String(k)} antenas receptoras y MRC, ¿qué cota superior sobre la pérdida de tasa por desvanecimiento se deduce de las dos cotas de capacidad ergódica?`,
              `With ${String(k)} receive antennas and MRC, what upper bound on the fading rate loss follows from the two ergodic-capacity bounds?`,
            ),
            answer: numeric(awgn(k * snr) - awgn((k - 1) * snr), 'b/s/Hz', 2),
            hint: t(
              r`Usa el acotamiento $\log_2(1+(K-1)\gamma)\le C_{\text{erg}}\le\log_2(1+K\gamma)$.`,
              r`Use the sandwich bound $\log_2(1+(K-1)\gamma)\le C_{\text{erg}}\le\log_2(1+K\gamma)$.`,
            ),
            solution: [
              {
                say: t(
                  'A alta SNR, la brecha entre las cotas superior e inferior es:',
                  'At high SNR, the gap between upper and lower bounds is:',
                ),
                tex: r`\log_2\frac{K}{K-1}=\log_2\frac{${String(k)}}{${String(k - 1)}}=${n(Math.log2(k / (k - 1)), 2)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'ofdm-numbers',
    title: {
      es: 'Dimensionado de símbolos OFDM',
      en: 'OFDM symbol sizing',
    },
    summary: {
      es: 'Sobrecarga del prefijo cíclico y ventana de diseño en canales subdispersos.',
      en: 'Cyclic prefix overhead and the underspread design window.',
    },
    lesson: '/fast-fading',
    part: 2,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const spread = choose([4, 5, 2])
      const band = choose([15.36, 7.68, 30.72])
      const size = choose([1024, 512, 2048])
      const useful = size / band
      const overhead = spread / (useful + spread)
      const target = choose([0.05, 0.1])
      const needed = (spread * (1 - target)) / target
      return {
        statement: [
          t(
            r`Un enlace OFDM muestrea a ${n(band)} MHz con ${String(size)} subportadoras. La dispersión máxima de retardo es ${String(spread)} µs y la longitud del prefijo cíclico se fija igual a $T_d$.`,
            r`An OFDM link samples at ${n(band)} MHz with ${String(size)} subcarriers. Maximum delay spread is ${String(spread)} µs, and the cyclic prefix length is set equal to $T_d$.`,
          ),
        ],
        parts: [
          {
            ask: t(
              '¿Cuál es la duración útil de símbolo $T_u$?',
              'What is the useful symbol duration $T_u$?',
            ),
            answer: numeric(useful, 'µs', 1),
            hint: t(
              'Divide el tamaño de la FFT entre la frecuencia de muestreo.',
              'Divide FFT size by sampling rate.',
            ),
            solution: [
              {
                say: t('Calcula la duración útil:', 'Compute useful duration:'),
                tex: r`T_u=\frac{${String(size)}}{${n(band)}\ \text{MHz}}=${n(useful, 1)}\ \mu\text{s}`,
              },
            ],
          },
          {
            ask: t(
              '¿Qué fracción del tiempo de símbolo corresponde al prefijo cíclico?',
              'What fraction of symbol time goes to the cyclic prefix?',
            ),
            answer: numeric(overhead, '', 3),
            hint: t(
              r`Evalúa $T_{cp}/(T_u+T_{cp})$.`,
              r`Evaluate $T_{cp}/(T_u+T_{cp})$.`,
            ),
            solution: [
              {
                say: t(
                  'Calcula la sobrecarga del prefijo:',
                  'Compute prefix overhead:',
                ),
                tex: r`\frac{${String(spread)}}{${n(useful, 1)}+${String(spread)}}=${n(overhead)}`,
              },
            ],
          },
          {
            ask: t(
              `¿Cuánto debe durar $T_u$ para mantener la sobrecarga del prefijo cíclico en el ${String(100 * target)}% o menos?`,
              `How long must $T_u$ be to keep cyclic prefix overhead at or below ${String(100 * target)}%?`,
            ),
            answer: numeric(needed, 'µs', 0),
            hint: t(
              'Despeja $T_u$ en $T_{cp}/(T_u+T_{cp}) = \\text{objetivo}$.',
              'Solve $T_{cp}/(T_u+T_{cp}) = \\text{target}$ for $T_u$.',
            ),
            solution: [
              {
                say: t('Despeja $T_u$:', 'Solve for $T_u$:'),
                tex: r`T_u=T_{cp}\,\frac{1-${n(target)}}{${n(target)}}=${n(needed, 1)}\ \mu\text{s}`,
              },
            ],
          },
          {
            ask: t(
              '¿Por qué no hacer los símbolos OFDM diez veces más largos todavía para eliminar la sobrecarga?',
              'Why not make OFDM symbols ten times longer still to eliminate overhead?',
            ),
            answer: {
              kind: 'choice',
              options: [
                {
                  text: t(
                    'El canal variaría durante un mismo símbolo, rompiendo la ortogonalidad entre subportadoras.',
                    'The channel would vary during one symbol, breaking subcarrier orthogonality.',
                  ),
                  right: true,
                  reply: t(
                    r`La variación temporal provoca dispersión Doppler e interferencia entre portadoras; $T_u$ debe mantenerse muy por debajo de $T_c$.`,
                    r`Time variation causes Doppler spread and inter-carrier interference; $T_u$ must stay well below $T_c$.`,
                  ),
                },
                {
                  text: t(
                    'Aumentaría la potencia total de ruido.',
                    'Total noise power would increase.',
                  ),
                  reply: t(
                    'La potencia de ruido depende del ancho de banda total, que permanece igual.',
                    'Noise power depends on total bandwidth, which is unchanged.',
                  ),
                },
              ],
            },
            hint: t(
              'Ten en cuenta el desplazamiento Doppler cuando el receptor se mueve.',
              'Consider Doppler shift when the receiver moves.',
            ),
            solution: [
              {
                say: t(
                  r`OFDM exige $T_d\ll T_u\ll T_c$.`,
                  r`OFDM requires $T_d\ll T_u\ll T_c$.`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
]
