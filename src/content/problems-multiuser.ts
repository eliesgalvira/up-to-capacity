import { awgn } from '@/domain/gaussian.ts'
import { bisect, fromDb } from '@/domain/math.ts'
import {
  downlinkFdmaBest,
  downlinkSuperposition,
  onOff,
  rateSplit,
  uplinkFdma,
  uplinkRegion,
} from '@/domain/multiuser.ts'
import { translator, type Locale } from '@/lib/locale-context.ts'
import type { Problem } from './problem-types.ts'
import { count, n, numeric } from './problems-capacity.ts'

const r = String.raw

export const PART_THREE: ReadonlyArray<Problem> = [
  {
    id: 'near-and-far',
    title: {
      es: 'Enlace ascendente asimétrico con dos usuarios',
      en: 'Asymmetric two-user uplink',
    },
    summary: {
      es: 'Vértices SIC, tasa simétrica y pérdida de FDMA.',
      en: 'SIC corners, symmetric rate, and FDMA loss.',
    },
    lesson: '/uplink',
    part: 3,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const s1 = choose([100, 63, 200])
      const s2 = choose([3, 1, 7])
      const region = uplinkRegion(s1, s2)
      const half = uplinkFdma(s1, s2, 0.5)
      const optimal = s1 / (s1 + s2)
      const fair = uplinkFdma(s1, s2, optimal)
      return {
        statement: [
          t(
            r`Dos móviles transmiten en la misma banda hacia una estación base con SNR recibidas $S_1=${String(s1)}$ y $S_2=${String(s2)}$ (lineales) en ruido blanco gaussiano.`,
            r`Two phones transmit on the same band to one base station with received SNRs $S_1=${String(s1)}$ and $S_2=${String(s2)}$ (linear) in white Gaussian noise.`,
          ),
        ],
        parts: [
          {
            ask: t(
              '¿Cuál es la tasa suma máxima?',
              'What is the maximum sum rate?',
            ),
            answer: numeric(region.sum, 'b/s/Hz'),
            hint: t(
              'La capacidad suma coincide con la de un único transmisor con SNR combinada $S_1+S_2$.',
              'Sum capacity matches a single transmitter with combined SNR $S_1+S_2$.',
            ),
            solution: [
              {
                say: t('Suma ambas SNR recibidas:', 'Add both received SNRs:'),
                tex: r`\log_2(1+${String(s1)}+${String(s2)})=${n(region.sum)}`,
              },
            ],
          },
          {
            ask: t(
              'Con SIC decodificando primero al móvil 1, ¿qué tasa consigue el móvil 1?',
              'With SIC decoding phone 1 first, what rate does phone 1 achieve?',
            ),
            answer: numeric(region.b.r1, 'b/s/Hz'),
            hint: t(
              'El móvil 1 trata al móvil 2 como ruido gaussiano.',
              'Phone 1 treats phone 2 as Gaussian noise.',
            ),
            solution: [
              {
                say: t(
                  'Calcula la tasa del móvil 1 con el móvil 2 como interferencia:',
                  "Compute phone 1's rate with phone 2 as interference:",
                ),
                tex: r`R_1=\log_2\!\left(1+\frac{${String(s1)}}{1+${String(s2)}}\right)=${n(region.b.r1)}`,
              },
              {
                say: t(
                  r`Después se decodifica al móvil 2 sin interferencia a $\log_2(${String(1 + s2)})=${n(region.b.r2)}$, alcanzando la capacidad suma.`,
                  r`Phone 2 is then decoded interference-free at $\log_2(${String(1 + s2)})=${n(region.b.r2)}$, hitting the sum capacity.`,
                ),
              },
            ],
          },
          {
            ask: t(
              'Si se invierte el orden de decodificación, ¿qué tasa obtiene el móvil 2?',
              'If the decoding order is reversed, what rate does phone 2 get?',
            ),
            answer: numeric(region.a.r2, 'b/s/Hz'),
            hint: t(
              'Ahora el móvil 2 trata al móvil 1 (más fuerte) como interferencia.',
              'Phone 2 now treats the strong phone 1 as interference.',
            ),
            solution: [
              {
                say: t(
                  'Calcula la tasa del móvil 2 bajo interferencia del móvil 1:',
                  "Compute phone 2's rate under interference from phone 1:",
                ),
                tex: r`R_2=\log_2\!\left(1+\frac{${String(s2)}}{1+${String(s1)}}\right)=${n(region.a.r2)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Cuál es la máxima tasa igual (simétrica) que ambos móviles pueden lograr a la vez?',
              'What is the maximum equal (symmetric) rate both phones can achieve together?',
            ),
            answer: numeric(region.symmetric, 'b/s/Hz'),
            hint: t(
              'Toma el mínimo entre las dos cotas individuales y la mitad de la capacidad suma.',
              'Take the minimum of the two solo bounds and half the sum capacity.',
            ),
            solution: [
              {
                say: t(
                  'Comprueba las tres restricciones:',
                  'Check all three constraints:',
                ),
                tex: r`\min\big(${n(region.r1Max)},\;${n(region.r2Max)},\;${n(region.sum / 2)}\big)=${n(region.symmetric)}`,
              },
              {
                say: t(
                  'El móvil 2 alcanza antes su tope individual; el móvil 1 todavía puede subir su tasa por encima de este valor.',
                  'Phone 2 hits its single-user cap first; phone 1 can still increase its rate above this value.',
                ),
              },
            ],
          },
          {
            ask: t(
              r`Con FDMA de igual ancho de banda ($a=\frac12$), ¿cuál es la tasa suma?`,
              r`Under equal-bandwidth FDMA ($a=\frac12$), what is the sum rate?`,
            ),
            answer: numeric(half.r1 + half.r2, 'b/s/Hz'),
            hint: t(
              'Concentrar toda la potencia en la mitad de la banda duplica la SNR en banda de cada usuario.',
              "Putting all power in half the band doubles each user's in-band SNR.",
            ),
            solution: [
              {
                say: t(
                  'Suma las dos tasas en media banda:',
                  'Sum both half-band rates:',
                ),
                tex: r`\tfrac12\log_2(1+${String(2 * s1)})+\tfrac12\log_2(1+${String(2 * s2)})=${n(half.r1)}+${n(half.r2)}=${n(half.r1 + half.r2)}`,
              },
              {
                say: t(
                  r`FDMA iguala la capacidad suma solo en $a=${n(100 * optimal, 1)}\%$, dejando al móvil 2 con apenas ${n(fair.r2)} b/s/Hz.`,
                  r`FDMA matches sum capacity only at $a=${n(100 * optimal, 1)}\%$, which leaves phone 2 with only ${n(fair.r2)} b/s/Hz.`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'equal-rates',
    title: {
      es: 'División de tasas en enlace ascendente',
      en: 'Uplink rate splitting for equal rates',
    },
    summary: {
      es: r`Elegir $\theta$ para tasas iguales en la capacidad suma.`,
      en: r`Choosing $\theta$ for equal rates at sum capacity.`,
    },
    lesson: '/uplink',
    part: 3,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const [s1, s2] = choose([
        [20, 15],
        [30, 18],
        [15, 9],
        [40, 24],
      ])
      const target = awgn(s1 + s2) / 2
      const rest = s2 / (2 ** target - 1) - 1
      const theta = 1 - rest / s1
      const split = rateSplit(s1, s2, theta)
      const root = Math.sqrt(1 + s1 + s2)
      return {
        statement: [
          t(
            r`Dos usuarios en enlace ascendente llegan con SNR $S_1=${String(s1)}$ y $S_2=${String(s2)}$ (lineales). Para lograr tasas iguales en la capacidad suma máxima sin compartición temporal, el usuario 1 divide su potencia en la capa 1 (fracción $\theta$, decodificada primero) y la capa 2 (fracción $1-\theta$, decodificada tras el usuario 2).`,
            r`Two uplink users arrive with SNRs $S_1=${String(s1)}$ and $S_2=${String(s2)}$ (linear). To achieve equal rates at maximum sum capacity without time sharing, user 1 splits its power into layer 1 (fraction $\theta$, decoded first) and layer 2 (fraction $1-\theta$, decoded after user 2).`,
          ),
        ],
        parts: [
          {
            ask: t(
              '¿Qué tasa igual consigue cada usuario?',
              'What equal rate does each user achieve?',
            ),
            answer: numeric(target, 'b/s/Hz'),
            hint: t(
              'Toma la mitad de la capacidad suma.',
              'Take half of the sum capacity.',
            ),
            solution: [
              {
                say: t(
                  'Calcula la mitad de la capacidad suma:',
                  'Compute half of the sum capacity:',
                ),
                tex: r`\tfrac12\log_2(1+${String(s1)}+${String(s2)})=\log_2${n(root)}=${n(target)}`,
              },
            ],
          },
          {
            ask: t(
              r`¿Qué fracción de potencia $\theta$ da al usuario 2 esa tasa?`,
              r`What power fraction $\theta$ gives user 2 that rate?`,
            ),
            answer: numeric(theta, '', 3),
            hint: t(
              r`El usuario 2 ve la capa 2 del usuario 1 como ruido: $1+\frac{S_2}{1+(1-\theta)S_1}=${n(root)}$.`,
              r`User 2 sees layer 2 of user 1 as noise: $1+\frac{S_2}{1+(1-\theta)S_1}=${n(root)}$.`,
            ),
            solution: [
              {
                say: t(
                  'Despeja la potencia de la capa 2 $(1-\\theta)S_1$ y luego $\\theta$:',
                  'Solve for layer-2 power $(1-\\theta)S_1$, then $\\theta$:',
                ),
                tex: r`(1-\theta)S_1=\frac{${String(s2)}}{${n(root)}-1}-1=${n(rest)}\;\Rightarrow\;\theta=1-\frac{${n(rest)}}{${String(s1)}}=${n(theta, 4)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Cuál es la tasa de la segunda capa del usuario 1?',
              "What is the rate of user 1's second layer?",
            ),
            answer: numeric(split.last, 'b/s/Hz'),
            hint: t(
              'La capa 2 se decodifica la última, sin interferencia.',
              'Layer 2 is decoded last with zero interference.',
            ),
            solution: [
              {
                say: t(
                  'Evalúa la tasa sin interferencia de la capa 2:',
                  'Evaluate the interference-free rate of layer 2:',
                ),
                tex: r`\log_2(1+${n(rest)})=${n(split.last)}`,
              },
              {
                say: t(
                  r`La capa 1 transporta ${n(split.first)} b/s/Hz, sumando ${n(split.first + split.last)} b/s/Hz para el usuario 1.`,
                  r`Layer 1 carries ${n(split.first)} b/s/Hz, summing to ${n(split.first + split.last)} b/s/Hz for user 1.`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'voice-cell',
    title: {
      es: 'Capacidad de voz de una celda CDMA',
      en: 'Voice capacity of a CDMA cell',
    },
    summary: {
      es: 'Interferencia como ruido frente a cancelación sucesiva de interferencia.',
      en: 'Treating interference as noise vs. successive interference cancellation.',
    },
    lesson: '/uplink',
    part: 3,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const kbps = choose([10, 12, 8])
      const mhz = choose([1.25, 1, 2])
      const snrDb = choose([-10, -13, -7])
      const snr = fromDb(snrDb)
      const rate = kbps / (mhz * 1000)
      const sinr = 2 ** rate - 1
      const cdma = Math.floor(1 + 1 / sinr - 1 / snr + 1e-9)
      const sic = Math.floor(
        bisect((k) => k * rate - awgn(k * snr), 10, 1e5) + 1e-9,
      )
      return {
        statement: [
          t(
            r`Cada llamada de voz requiere ${String(kbps)} kbit/s en una banda compartida de ${n(mhz)} MHz. El control de potencia iguala la SNR recibida de cada llamada a ${n(snrDb).replace('-', '−')} dB en toda la banda. Supón códigos que alcanzan la capacidad.`,
            r`Each voice call requires ${String(kbps)} kbit/s in a shared ${n(mhz)} MHz band. Power control equalizes every call's received SNR to ${n(snrDb).replace('-', '−')} dB across the full band. Assume capacity-achieving codes.`,
          ),
        ],
        parts: [
          {
            ask: t(
              '¿Qué SINR requiere cada llamada?',
              'What SINR does each call require?',
            ),
            answer: numeric(sinr, '', 7),
            hint: t(
              r`Despeja la SINR en $B\log_2(1+\text{SINR})=R$.`,
              r`Solve $B\log_2(1+\text{SINR})=R$ for SINR.`,
            ),
            solution: [
              {
                say: t(
                  'Invierte la fórmula de capacidad AWGN:',
                  'Invert the AWGN capacity formula:',
                ),
                tex: r`2^{${String(kbps)}/${String(mhz * 1000)}}-1=${n(sinr, 7)}`,
              },
            ],
          },
          {
            ask: t(
              'Tratando todas las demás llamadas como ruido, ¿cuántas llamadas caben en la celda?',
              'Treating all other calls as noise, how many calls fit in the cell?',
            ),
            answer: count(cdma, t('llamadas', 'calls')),
            hint: t(
              r`Despeja $K$ en $\frac{P}{N+(K-1)P}\ge\text{SINR}$ y redondea hacia abajo (conserva toda la precisión de la SINR).`,
              r`Solve $\frac{P}{N+(K-1)P}\ge\text{SINR}$ for $K$ and round down (keep full precision in SINR).`,
            ),
            solution: [
              {
                say: t(
                  'Reordena con $P/N$ igual a la SNR lineal:',
                  'Rearrange with $P/N$ equal to the linear SNR:',
                ),
                tex: r`K\le1+\frac{1}{\text{SINR}}-\frac{1}{P/N}=1+${n(1 / sinr, 1)}-${n(1 / snr, 1)}\;\Rightarrow\;K=${String(cdma)}`,
              },
            ],
          },
          {
            ask: t(
              'Con SIC ideal y reparto justo de órdenes de decodificación, ¿cuántas llamadas caben?',
              'With ideal SIC and fair sharing of decoding orders, how many calls fit?',
            ),
            answer: count(sic, t('llamadas', 'calls')),
            hint: t(
              r`Resuelve numéricamente la cota de tasa suma $K\,R/B\le\log_2(1+K\cdot P/N)$.`,
              r`Solve the sum-rate bound $K\,R/B\le\log_2(1+K\cdot P/N)$ numerically.`,
            ),
            solution: [
              {
                say: t(
                  r`Repartir los órdenes de decodificación (o decodificar conjuntamente) asigna a cada llamada una fracción igual de la capacidad suma, así que basta con que quepa la tasa total:`,
                  r`Sharing decoding orders (or joint decoding) gives every call an equal fraction of the sum capacity, so only the total rate must fit:`,
                ),
                tex: r`${n(rate, 4)}\,K\le\log_2(1+${n(snr, 4)}\,K)\;\Rightarrow\;K=${String(sic)}`,
              },
              {
                say: t(
                  r`Son ${n(sic / cdma, 1)}× más llamadas, aunque cancelar cientos de señales sin propagación de errores resulta difícil en la práctica.`,
                  r`That is ${n(sic / cdma, 1)}× more calls, though canceling hundreds of signals without error propagation is difficult in practice.`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'edge-user',
    title: {
      es: 'Reparto de potencia en enlace descendente',
      en: 'Two-user downlink power split',
    },
    summary: {
      es: 'Codificación por superposición frente a FDMA para un usuario cercano y otro en el borde de celda.',
      en: 'Superposition coding vs. FDMA for a near user and cell-edge user.',
    },
    lesson: '/downlink',
    part: 3,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const g1 = choose([1000, 300, 100])
      const g2 = choose([1, 3, 2])
      const keep = choose([0.9, 0.8])
      const target = keep * awgn(g2)
      const alpha = ((1 + g2) / 2 ** target - 1) / g2
      const p = downlinkSuperposition(g1, g2, alpha)
      const f = downlinkFdmaBest(g1, g2, target)
      return {
        statement: [
          t(
            r`A plena potencia de la estación base, un usuario cercano tiene SNR $\gamma_1=${String(g1)}$ y un usuario en el borde de la celda tiene SNR $\gamma_2=${String(g2)}$ (lineales). Con codificación por superposición, el usuario de borde debe conservar el ${String(100 * keep)}% de su tasa en solitario.`,
            r`At full base-station power, a near user has SNR $\gamma_1=${String(g1)}$ and a cell-edge user has SNR $\gamma_2=${String(g2)}$ (linear). Under superposition coding, the edge user must keep ${String(100 * keep)}% of its solo rate.`,
          ),
        ],
        parts: [
          {
            ask: t(
              '¿Qué tasa debe alcanzar el usuario de borde?',
              'What rate must the edge user achieve?',
            ),
            answer: numeric(target, 'b/s/Hz'),
            hint: t(
              'Escala la capacidad individual del usuario de borde.',
              "Scale the edge user's single-user capacity.",
            ),
            solution: [
              {
                say: t(
                  'Multiplica la capacidad individual por la fracción exigida:',
                  'Multiply single-user capacity by the required fraction:',
                ),
                tex: r`${n(keep)}\cdot\log_2(1+${String(g2)})=${n(target)}`,
              },
            ],
          },
          {
            ask: t(
              r`¿Qué fracción de potencia $\alpha$ se puede asignar al usuario cercano?`,
              r`What power fraction $\alpha$ can be allocated to the near user?`,
            ),
            answer: numeric(alpha, '', 4),
            hint: t(
              r`Reescribe $R_2=\log_2\frac{1+\gamma_2}{1+\alpha\gamma_2}$ y despeja $\alpha$.`,
              r`Rewrite $R_2=\log_2\frac{1+\gamma_2}{1+\alpha\gamma_2}$ and solve for $\alpha$.`,
            ),
            solution: [
              {
                say: t(
                  'Despeja $\\alpha$ en la forma de una sola fracción:',
                  'Solve the single-fraction form for $\\alpha$:',
                ),
                tex: r`1+\alpha\gamma_2=\frac{1+\gamma_2}{2^{R_2}}=${n((1 + g2) / 2 ** target, 4)}\;\Rightarrow\;\alpha=${n(alpha, 4)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Qué tasa consigue el usuario cercano?',
              'What rate does the near user achieve?',
            ),
            answer: numeric(p.r1, 'b/s/Hz'),
            hint: t(
              'El usuario cercano cancela primero la palabra código del usuario de borde.',
              "The near user cancels the edge user's codeword first.",
            ),
            solution: [
              {
                say: t(
                  'Tras la cancelación, el usuario cercano ve un canal limpio con fracción de potencia $\\alpha$:',
                  'After cancellation, the near user sees a clean channel with power fraction $\\alpha$:',
                ),
                tex: r`R_1=\log_2(1+${n(alpha, 4)}\cdot${String(g1)})=${n(p.r1)}`,
              },
              {
                say: t(
                  r`El mejor FDMA con la misma tasa de borde daría al usuario cercano solo ${n(f.r1)} b/s/Hz.`,
                  r`Best FDMA at the same edge-user rate would give the near user only ${n(f.r1)} b/s/Hz.`,
                ),
              },
            ],
          },
          {
            ask: t(
              '¿Por qué está garantizado que el usuario cercano puede decodificar la palabra código del usuario de borde?',
              "Why is the near user guaranteed to decode the edge user's codeword?",
            ),
            answer: {
              kind: 'choice',
              options: [
                {
                  text: t(
                    'Recibe la misma mezcla de señales con mayor SNR.',
                    'It receives the same signal mixture with higher SNR.',
                  ),
                  right: true,
                  reply: t(
                    r`Como $\frac{(1-\alpha)\gamma}{1+\alpha\gamma}$ crece con $\gamma$, cualquier tasa decodificable a $\gamma_2$ también lo es a $\gamma_1>\gamma_2$.`,
                    r`Since $\frac{(1-\alpha)\gamma}{1+\alpha\gamma}$ increases with $\gamma$, any rate decodable at $\gamma_2$ is also decodable at $\gamma_1>\gamma_2$.`,
                  ),
                },
                {
                  text: t(
                    'La estación base le envía una copia aparte.',
                    'The base station sends it a separate copy.',
                  ),
                  reply: t(
                    'Ambos usuarios reciben exactamente la misma señal de difusión.',
                    'Both users receive the exact same broadcast signal.',
                  ),
                },
              ],
            },
            hint: t(
              'Compara la SINR de la palabra código del usuario de borde en ambos receptores.',
              "Compare the SINR of the edge user's codeword at both receivers.",
            ),
            solution: [
              {
                say: t(
                  'Ambos flujos sufren la misma ganancia de canal en cada receptor, así que una $\\gamma$ mayor reduce estrictamente el nivel relativo de ruido.',
                  'Both streams experience the same channel gain at each receiver, so higher $\\gamma$ strictly lowers the relative noise floor.',
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'tunnel-users',
    title: {
      es: 'Diversidad multiusuario con canales ON/OFF',
      en: 'Multiuser diversity with ON/OFF users',
    },
    summary: {
      es: 'Planificación oportunista frente a FDMA en canales ON/OFF independientes.',
      en: 'Opportunistic scheduling vs. FDMA on independent ON/OFF channels.',
    },
    lesson: '/many-users',
    part: 3,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const on = choose([0.25, 0.2, 0.4])
      const users = choose([8, 6, 10])
      const snr = choose([4, 2, 8])
      const o = onOff(snr, users, on)
      const busy = choose([0.99, 0.95])
      const needed = Math.ceil(Math.log(1 - busy) / Math.log(1 - on) - 1e-9)
      return {
        statement: [
          t(
            r`${String(users)} móviles se desplazan por una ciudad. Cada uno tiene de forma independiente $|h|^2=1$ (ON) con probabilidad ${n(on)} y $|h|^2=0$ (OFF) el resto del tiempo. Los estados varían rápido a lo largo de una palabra código con CSIT completo, y la SNR media total transmitida es $KP/N_0=${String(snr)}$ (lineal).`,
            r`${String(users)} phones move through a city. Each independently has $|h|^2=1$ (ON) with probability ${n(on)} and $|h|^2=0$ (OFF) otherwise. States vary rapidly across a codeword with full CSIT, and total mean transmit SNR is $KP/N_0=${String(snr)}$ (linear).`,
          ),
        ],
        parts: [
          {
            ask: t(
              '¿Qué fracción del tiempo está en ON al menos un móvil?',
              'What fraction of the time is at least one phone ON?',
            ),
            answer: numeric(o.active, '', 3),
            hint: t(
              'Toma el complementario de que todos los móviles estén en OFF.',
              'Take the complement of all phones being OFF.',
            ),
            solution: [
              {
                say: t(
                  'Calcula la probabilidad de que al menos un canal esté en ON:',
                  'Compute the probability that at least one channel is ON:',
                ),
                tex: r`a=1-(1-${n(on)})^{${String(users)}}=${n(o.active, 4)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Cuál es la tasa suma si se planifica un móvil en ON en cada ranura activa?',
              'What is the sum rate when one ON phone is scheduled per active slot?',
            ),
            answer: numeric(o.best, 'b/s/Hz'),
            hint: t(
              'El presupuesto medio de potencia se concentra en la fracción activa $a$.',
              'The average power budget concentrates into the active fraction $a$.',
            ),
            solution: [
              {
                say: t(
                  r`Durante las ranuras activas, la SNR transmitida sube a $${String(snr)}/${n(o.active, 4)}=${n(snr / o.active)}$:`,
                  r`During active slots, transmit SNR boosts to $${String(snr)}/${n(o.active, 4)}=${n(snr / o.active)}$:`,
                ),
                tex: r`${n(o.active, 4)}\cdot\log_2(1+${n(snr / o.active)})=${n(o.best)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Cuál es la tasa suma con FDMA, donde cada móvil transmite en su propia subbanda siempre que está en ON?',
              'What is the sum rate under FDMA, where each phone transmits on its own subband whenever it is ON?',
            ),
            answer: numeric(o.fdma, 'b/s/Hz'),
            hint: t(
              r`Cada subbanda está activa una fracción ${n(on)} del tiempo.`,
              r`Each subband is active a fraction ${n(on)} of the time.`,
            ),
            solution: [
              {
                say: t(
                  r`Cada subbanda recibe un refuerzo de potencia $1/${n(on)}$ durante su fracción activa:`,
                  r`Each subband sees power boost $1/${n(on)}$ during its active fraction:`,
                ),
                tex: r`${n(on)}\cdot\log_2(1+${n(snr / on)})=${n(o.fdma)}`,
              },
            ],
          },
          {
            ask: t(
              `¿Cuántos móviles hacen falta para mantener la celda activa al menos el ${String(100 * busy)}% del tiempo?`,
              `How many phones are needed to keep the cell active at least ${String(100 * busy)}% of the time?`,
            ),
            answer: count(needed, t('móviles', 'phones')),
            hint: t(
              r`Resuelve $(1-p)^K\le${n(1 - busy)}$ y redondea hacia arriba.`,
              r`Solve $(1-p)^K\le${n(1 - busy)}$ and round up.`,
            ),
            solution: [
              {
                say: t(
                  'Toma logaritmos y redondea hacia arriba:',
                  'Take logarithms and round up:',
                ),
                tex: r`K\ge\frac{\ln${n(1 - busy)}}{\ln${n(1 - on)}}=${n(Math.log(1 - busy) / Math.log(1 - on), 2)}\;\Rightarrow\;K=${String(needed)}`,
              },
            ],
          },
        ],
      }
    },
  },
]
