import { Ask, Derivation, Result, Slip, Table } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { CloudFigure, DownlinkFigure } from '@/figures/multiuser.tsx'
import { useLocale } from '@/lib/locale-context.ts'

const r = String.raw

export function DownlinkPage() {
  const { t } = useLocale()
  return (
    <Lesson
      lead={t(
        'En el enlace descendente (*downlink*), una misma estación base transmite a la vez a un usuario cercano y a otro en el borde de la celda. Sumar sus palabras código y dejar que el usuario cercano cancele la interferencia supera a la división ortogonal.',
        'On the downlink, one base station transmits to both a near user and a cell-edge user. Adding their codewords together and letting the near user cancel interference beats orthogonal splitting.',
      )}
      sections={[
        {
          id: 'difference',
          title: t(
            'Enlace ascendente frente a descendente',
            'Uplink vs. downlink',
          ),
          body: (
            <>
              <Table
                head={[
                  '',
                  t('Ascendente (MAC)', 'Uplink (MAC)'),
                  t('Descendente (difusión)', 'Downlink (BC)'),
                ]}
                rows={[
                  [
                    t('Presupuesto de potencia', 'Power budget'),
                    t('separado por usuario', 'separate per user'),
                    t(
                      'una potencia total compartida',
                      'one shared total power',
                    ),
                  ],
                  [
                    t('Ganancia del canal', 'Channel gain'),
                    t(
                      'cada usuario tiene su propia ganancia',
                      'each user has its own gain',
                    ),
                    t(
                      'ambos flujos ven la misma ganancia en un receptor dado',
                      'both streams see the same gain at a given receiver',
                    ),
                  ],
                  [
                    t('Receptores', 'Receivers'),
                    t('un receptor conjunto', 'one joint receiver'),
                    t(
                      'receptores separados con ruido independiente',
                      'separate receivers with independent noise',
                    ),
                  ],
                ]}
              />
              <P>
                {t(
                  r`Sean $\gamma_1=P|h_1|^2/N_0$ y $\gamma_2=P|h_2|^2/N_0$ las SNR de cada usuario si recibiera toda la potencia de la estación base, ordenados de modo que $\gamma_1>\gamma_2$ (el usuario 1 es el más fuerte).`,
                  r`Let $\gamma_1=P|h_1|^2/N_0$ and $\gamma_2=P|h_2|^2/N_0$ denote each user's SNR if it received all base-station power, ordered so $\gamma_1>\gamma_2$ (user 1 is stronger).`,
                )}
              </P>
            </>
          ),
        },
        {
          id: 'superposition',
          title: t(
            'Codificación por superposición y SIC',
            'Superposition coding and SIC',
          ),
          body: (
            <>
              <P>
                {t(
                  r`La estación base transmite la suma de dos palabras código independientes, asignando una fracción de potencia $\alpha$ al usuario fuerte y $1-\alpha$ al usuario débil:`,
                  r`The base station transmits the sum of two independent codewords, assigning power fraction $\alpha$ to the strong user and $1-\alpha$ to the weak user:`,
                )}
              </P>
              <List
                items={[
                  t(
                    r`El **usuario débil** decodifica directamente su palabra código tratando la señal del usuario fuerte como ruido.`,
                    r`The **weak user** decodes its own codeword directly, treating the strong user's signal as noise.`,
                  ),
                  t(
                    r`El **usuario fuerte** decodifica primero la palabra código del usuario débil, la resta y después decodifica la suya libre de interferencia.`,
                    r`The **strong user** first decodes the weak user's codeword, subtracts it, and then decodes its own codeword free of interference.`,
                  ),
                ]}
              />
              <Result
                name={t(
                  'Región de capacidad por superposición en enlace descendente',
                  'Downlink superposition capacity region',
                )}
                tex={r`R_1=\log_2(1+\alpha\gamma_1),\qquad R_2=\log_2\!\left(1+\frac{(1-\alpha)\gamma_2}{1+\alpha\gamma_2}\right)`}
                when={t(
                  r`Al variar $\alpha\in[0,1]$ se recorre toda la frontera de la región de capacidad de un canal de difusión gaussiano con una antena.`,
                  r`Varying $\alpha\in[0,1]$ traces the entire capacity region boundary for a single-antenna Gaussian broadcast channel.`,
                )}
              />
              <Derivation
                title={t(
                  'Por qué el usuario fuerte siempre puede decodificar al débil',
                  "Why the strong user can always decode the weak user's stream",
                )}
                steps={[
                  {
                    say: t(
                      r`En cualquier receptor con SNR a potencia completa $\gamma$, la palabra código del usuario débil tiene SINR:`,
                      r`At any receiver with full-power SNR $\gamma$, the weak user's codeword has SINR:`,
                    ),
                    tex: r`\frac{(1-\alpha)\gamma}{1+\alpha\gamma}`,
                  },
                  {
                    say: t(
                      r`Esta función es estrictamente creciente en $\gamma$. Por tanto, cualquier tasa decodificable por el usuario 2 con $\gamma_2$ también es decodificable por el usuario 1 con $\gamma_1>\gamma_2$.`,
                      r`This function increases monotonically with $\gamma$. Any rate decodable by user 2 at $\gamma_2$ is therefore also decodable by user 1 at $\gamma_1>\gamma_2$.`,
                    ),
                  },
                ]}
              />
              <DownlinkFigure />
              <P>
                {t(
                  r`Con $\alpha=10\%$, $\gamma_1=20$ dB y $\gamma_2=0$ dB, el usuario débil conserva el 86% de su tasa individual mientras que el usuario fuerte obtiene más del doble de la tasa que le daría el mejor FDMA.`,
                  r`At $\alpha=10\%$ with $\gamma_1=20$ dB and $\gamma_2=0$ dB, the weak user retains 86% of its single-user rate while the strong user gets more than twice the rate best FDMA could give it.`,
                )}
              </P>
              <Slip>
                {t(
                  r`En el enlace descendente, el orden de decodificación viene impuesto por las ganancias de canal. Solo el usuario más fuerte puede cancelar al más débil; invertir el orden obligaría al débil a decodificar una tasa pensada para un canal mejor.`,
                  r`On the downlink, the decoding order is dictated by the channel gains. Only the stronger user can cancel the weaker user; reversing the order forces the weaker user to decode a rate designed for a stronger channel.`,
                )}
              </Slip>
            </>
          ),
        },
        {
          id: 'picture',
          title: t('Vista de constelación', 'Constellation view'),
          body: (
            <>
              <P>
                {t(
                  r`Superponer un símbolo QPSK de alta potencia para el usuario débil con otro símbolo QPSK de baja potencia para el usuario fuerte forma una constelación jerárquica de 16 puntos agrupados en cuatro cuadrantes. En el borde de la celda, el ruido difumina cada grupo de 4 puntos en una nube y solo deja distinguir el cuadrante. Cerca de la estación base, los cuatro puntos dentro de cada cuadrante siguen siendo distinguibles.`,
                  r`Superposing a high-power QPSK symbol for the weak user with a low-power QPSK symbol for the strong user forms a 16-point constellation grouped into four quadrants. At the cell edge, noise blurs each 4-point cluster into a cloud, leaving only the quadrant readable. Near the base station, the four points inside each quadrant remain distinct.`,
                )}
              </P>
              <CloudFigure />
              <P>
                {t(
                  r`Los estándares de radiodifusión emplean esta idea como **modulación jerárquica**: una capa base robusta codificada en el cuadrante y una capa de refinamiento dentro de él, a cambio de una ligera penalización de ruido para el receptor débil.`,
                  r`Broadcast standards use this as **hierarchical modulation**: a robust base layer in the quadrant plus a refinement layer inside it, at a modest noise penalty to the weak receiver.`,
                )}
              </P>
            </>
          ),
        },
        {
          id: 'fair',
          title: t(
            'Asignación de potencia y K usuarios',
            'Power allocation and K users',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Asignar la mayor parte de la potencia al usuario débil apenas le perjudica (porque $\alpha\gamma_2$ es pequeña frente al ruido), mientras que incluso una fracción pequeña $\alpha$ da al usuario fuerte una SNR elevada porque $\gamma_1$ es grande.`,
                  r`Allocating most power to the weak user barely hurts it (since $\alpha\gamma_2$ is small relative to noise), while even a small fraction $\alpha$ gives the strong user high SNR because $\gamma_1$ is large.`,
                )}
              </P>
              <P>
                {t(
                  r`Para $K$ usuarios ordenados $\gamma_1>\gamma_2>\dots>\gamma_K$, cada usuario decodifica y cancela las señales de todos los usuarios más débiles, y luego decodifica la suya tratando las de todos los más fuertes como ruido:`,
                  r`For $K$ users ordered $\gamma_1>\gamma_2>\dots>\gamma_K$, each user decodes and cancels all weaker users' signals, then decodes its own while treating all stronger users' signals as noise:`,
                )}
              </P>
              <Eq>{r`\gamma_1>\gamma_2>\dots>\gamma_K:\qquad R_k=\log_2\!\left(1+\frac{\alpha_k\gamma_k}{1+\gamma_k\sum_{j<k}\alpha_j}\right)`}</Eq>
              <Ask
                question={t(
                  r`Dos usuarios en enlace descendente tienen ganancias de canal idénticas ($\gamma_1=\gamma_2$). ¿Cuánto gana la codificación por superposición frente a FDMA?`,
                  r`Two downlink users have identical channel gains ($\gamma_1=\gamma_2$). How much does superposition coding gain over FDMA?`,
                )}
                options={[
                  {
                    text: t('Cero.', 'Zero.'),
                    right: true,
                    reply: t(
                      r`Cuando $\gamma_1=\gamma_2=\gamma$, se cumple $R_1+R_2=\log_2(1+\gamma)$ para todo $\alpha$: la frontera colapsa en una recta que FDMA y la compartición en el tiempo alcanzan por igual.`,
                      r`When $\gamma_1=\gamma_2=\gamma$, $R_1+R_2=\log_2(1+\gamma)$ for every $\alpha$, collapsing the boundary to a straight line that FDMA and time sharing match.`,
                    ),
                  },
                  {
                    text: t('Alrededor de 1 b/s/Hz.', 'About 1 b/s/Hz.'),
                    reply: t(
                      r`Iguala ambas SNR en la figura de arriba: las tres curvas coinciden en una sola recta.`,
                      r`Set both SNRs equal in the figure above: all three curves coincide on one straight line.`,
                    ),
                  },
                ]}
              />
              <P>
                {t(
                  r`Igual que en el enlace ascendente, la codificación por superposición brilla cuando los usuarios tienen SNR dispares. FDMA tiene que dedicar un ancho de banda amplio al usuario débil, dejando inactivo al usuario fuerte en toda esa banda.`,
                  r`Just as in the uplink, superposition coding pays off when users have disparate SNRs. FDMA must allocate a wide bandwidth to the weak user, idling the strong user across that band.`,
                )}
              </P>
            </>
          ),
        },
      ]}
    />
  )
}
