import { Ask, Derivation, Result, Slip, Table } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import {
  BranchDensityFigure,
  DiversityFigure,
  HardeningFigure,
  InversionFigure,
} from '@/figures/fading.tsx'
import { useLocale } from '@/lib/locale-context.ts'

const r = String.raw

export function DiversityPage() {
  const { t } = useLocale()
  return (
    <Lesson
      lead={t(
        r`Con una antena, un solo desvanecimiento profundo rompe el enlace. Con $K$ antenas con desvanecimientos independientes, solo hay corte cuando todas fallan a la vez.`,
        r`With one antenna, a single deep fade breaks the link. With $K$ independently fading antennas, an outage occurs only when all $K$ fade at once.`,
      )}
      sections={[
        {
          id: 'sum',
          title: t(
            'Combinación de ramas independientes',
            'Combining independent branches',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Colocamos $K$ antenas receptoras lo bastante separadas para sufrir desvanecimientos independientes y las combinamos con MRC (combinación de relación máxima). La energía combinada $\beta=\sum_{k=1}^K|h_k|^2$ solo es pequeña cuando *todas* las ramas son pequeñas.`,
                  r`Place $K$ receive antennas far enough apart to fade independently and combine them with MRC. The combined energy $\beta=\sum_{k=1}^K|h_k|^2$ is small only when *every* branch is small.`,
                )}
              </P>
              <P>
                {t(
                  r`La suma de $K$ variables exponenciales independientes de media igual a 1 sigue una densidad Erlang-$K$:`,
                  r`The sum of $K$ independent unit-mean exponential variables has an Erlang-$K$ density:`,
                )}
              </P>
              <Eq>
                {t(
                  r`f(\beta)=\frac{\beta^{K-1}e^{-\beta}}{(K-1)!},\qquad F(\beta)\approx\frac{\beta^K}{K!}\ \text{cerca de } \beta=0`,
                  r`f(\beta)=\frac{\beta^{K-1}e^{-\beta}}{(K-1)!},\qquad F(\beta)\approx\frac{\beta^K}{K!}\ \text{near } \beta=0`,
                )}
              </Eq>
              <BranchDensityFigure />
              <Result
                name={t(
                  'Corte con K ramas independientes',
                  'Outage with K independent branches',
                )}
                tex={r`P_{\text{out}}\approx\frac{1}{K!}\left(\frac{2^R-1}{\gamma}\right)^{K}`}
                when={t(
                  r`MRC sobre ramas Rayleigh i.i.d. a SNR alta. El **orden de diversidad** es $K$, lo que da una pendiente de $-K$ en la curva log-log de probabilidad de corte a SNR alta.`,
                  r`MRC over i.i.d. Rayleigh branches at high SNR. The **diversity order** is $K$, giving a high-SNR log-log outage slope of $-K$.`,
                )}
              />
              <P>
                {t(
                  r`Añadir $K$ antenas receptoras aporta dos ganancias distintas: la **ganancia de potencia** desplaza la curva de corte $10\log_{10}K$ dB hacia la izquierda, mientras que la **ganancia de diversidad** aumenta su pendiente de $-1$ a $-K$.`,
                  r`Adding $K$ receive antennas provides two separate gains: **power gain** shifts the outage curve left by $10\log_{10}K$ dB, while **diversity gain** steepens its slope from $-1$ to $-K$.`,
                )}
              </P>
              <DiversityFigure />
            </>
          ),
        },
        {
          id: 'schemes',
          title: t('Esquemas de diversidad', 'Diversity schemes'),
          body: (
            <>
              <Table
                head={[
                  t('Esquema', 'Scheme'),
                  t('Energía', 'Energy'),
                  t('Div.', 'Div.'),
                  t('Ganancia', 'Gain'),
                  t('CSI', 'Known'),
                ]}
                rows={[
                  [
                    t('MRC (RX)', 'Receive MRC'),
                    r`$\sum|h_k|^2$`,
                    r`$K$`,
                    r`$K$`,
                    'CSIR',
                  ],
                  [
                    t('Selección', 'Selection'),
                    r`$\max|h_k|^2$`,
                    r`$K$`,
                    r`$\sum\frac1k$`,
                    'CSIR',
                  ],
                  [
                    t('MRT (TX)', 'Transmit MRT'),
                    r`$\sum|h_k|^2$`,
                    r`$K$`,
                    r`$K$`,
                    'TX+RX',
                  ],
                  [
                    'Alamouti (2 TX)',
                    r`$\frac12\sum|h_k|^2$`,
                    '2',
                    '1',
                    'CSIR',
                  ],
                  [
                    t('Repetición (2 TX)', 'Repetition (2 TX)'),
                    r`$\sum|h_k|^2$`,
                    '2',
                    '2',
                    'CSIR',
                  ],
                ]}
              />
              <P>
                {t(
                  r`Transmitir el mismo símbolo desde la antena 1 y luego desde la antena 2 logra la misma SNR combinada que MRC de 2 ramas en recepción, pero consume dos usos del canal por símbolo y reduce la tasa a la mitad.`,
                  r`Transmitting the same symbol from antenna 1 and then antenna 2 achieves the same combined SNR as 2-branch receive MRC, but takes two channel uses per symbol and cuts the rate in half.`,
                )}
              </P>
              <P>
                {t(
                  r`La combinación por selección conserva el orden de diversidad completo $K$: su probabilidad de corte es $(1-e^{-x})^K\approx x^K$ con $x=(2^R-1)/\gamma$, un factor $K!$ mayor que con MRC.`,
                  r`Selection combining keeps the full diversity order $K$: its outage is $(1-e^{-x})^K\approx x^K$ with $x=(2^R-1)/\gamma$, which is $K!$ times higher than MRC.`,
                )}
              </P>
              <P>
                {t(
                  r`**Diversidad en transmisión sin CSIT.** Enviar el mismo símbolo a la vez desde dos antenas transmisoras da una ganancia efectiva $h_1+h_2$, que sigue siendo una única gaussiana compleja con orden de diversidad 1. El **código de Alamouti** alcanza orden de diversidad 2 a tasa completa enviando dos símbolos en dos instantes de tiempo:`,
                  r`**Transmit diversity without CSIT.** Sending the same symbol simultaneously from two transmit antennas yields effective gain $h_1+h_2$, which is still a single complex Gaussian with diversity order 1. The **Alamouti code** achieves diversity order 2 at full rate by sending two symbols across two time instants:`,
                )}
              </P>
              <Eq>
                {t(
                  r`\begin{array}{c|cc} & \text{antena 1}&\text{antena 2}\\\hline \text{instante 1}&x_1&x_2\\ \text{instante 2}&x_2^*&-x_1^*\end{array}`,
                  r`\begin{array}{c|cc} & \text{antenna 1}&\text{antenna 2}\\\hline \text{instant 1}&x_1&x_2\\ \text{instant 2}&x_2^*&-x_1^*\end{array}`,
                )}
              </Eq>
              <Derivation
                title={t(
                  'Cómo desacopla el receptor los símbolos de Alamouti',
                  'How the receiver decouples Alamouti symbols',
                )}
                steps={[
                  {
                    say: t(
                      'Conjugamos la segunda muestra recibida y apilamos ambas observaciones.',
                      'Conjugate the second received sample and stack the two observations.',
                    ),
                    tex: t(
                      r`\begin{bmatrix}r_1\\r_2^*\end{bmatrix}=\begin{bmatrix}h_1\\-h_2^*\end{bmatrix}x_1+\begin{bmatrix}h_2\\h_1^*\end{bmatrix}x_2+\text{ruido}`,
                      r`\begin{bmatrix}r_1\\r_2^*\end{bmatrix}=\begin{bmatrix}h_1\\-h_2^*\end{bmatrix}x_1+\begin{bmatrix}h_2\\h_1^*\end{bmatrix}x_2+\text{noise}`,
                    ),
                  },
                  {
                    say: t(
                      r`Las dos columnas del canal efectivo son ortogonales ($h_1^*h_2-h_2h_1^*=0$), así que proyectar sobre cada columna cancela por completo el otro símbolo.`,
                      r`The two effective channel columns are orthogonal ($h_1^*h_2-h_2h_1^*=0$), so projecting onto each column cancels the other symbol completely.`,
                    ),
                  },
                  {
                    say: t(
                      r`Cada símbolo recibe la energía del canal $\|\mathbf h\|^2$ con la mitad de potencia transmitida por antena:`,
                      r`Each symbol receives channel energy $\|\mathbf h\|^2$ at half the transmit power per antenna:`,
                    ),
                    tex: r`\SNR=\tfrac12\|\mathbf h\|^2\gamma`,
                  },
                ]}
              />
              <Slip>
                {t(
                  r`El código de Alamouti con dos antenas iguala la pendiente de diversidad de MRC con dos antenas receptoras, pero queda 3 dB a la derecha porque el transmisor carece de CSIT para conformar el haz hacia el receptor.`,
                  r`Two-antenna Alamouti matches the diversity slope of 2-antenna receive MRC, but sits 3 dB to the right because the transmitter has no CSIT to beamform toward the receiver.`,
                )}
              </Slip>
            </>
          ),
        },
        {
          id: 'outage-capacity',
          title: t(
            'Impacto en la capacidad de corte',
            'Impact on outage capacity',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Para una probabilidad de corte pequeña $\varepsilon$, despejar de $P_{\text{out}}(R)\approx\frac{1}{K!}\big(\frac{2^R-1}{\gamma}\big)^K=\varepsilon$ produce:`,
                  r`For small outage probability $\varepsilon$, inverting $P_{\text{out}}(R)\approx\frac{1}{K!}\big(\frac{2^R-1}{\gamma}\big)^K=\varepsilon$ gives:`,
                )}
              </P>
              <Eq>{r`C_\varepsilon\approx\log_2\!\big(1+\gamma\,(K!\,\varepsilon)^{1/K}\big)`}</Eq>
              <P>
                {t(
                  r`Con $\varepsilon=1\%$, el factor de SNR efectiva pasa de $\approx 0.01$ para $K=1$ a $\approx\sqrt{0.02}\approx 0.141$ para $K=2$ (la inversión exacta da 0.149). A SNR baja, añadir una segunda antena receptora multiplica la capacidad de corte aproximadamente por 15.`,
                  r`At $\varepsilon=1\%$, the effective SNR multiplier jumps from $\approx 0.01$ for $K=1$ to $\approx\sqrt{0.02}\approx 0.141$ for $K=2$ (exact inversion gives 0.149). At low SNR, adding a second receive antenna increases outage capacity by roughly a factor of 15.`,
                )}
              </P>
              <Ask
                question={t(
                  r`A SNR muy baja y con un 1% de corte, ¿qué ofrece una tasa mayor: pasar de 1 a 2 antenas receptoras o multiplicar por 10 la potencia transmitida (10 dB)?`,
                  r`At very low SNR and 1% outage, which gives a higher rate: going from 1 to 2 receive antennas, or increasing transmit power by 10× (10 dB)?`,
                )}
                options={[
                  {
                    text: t(
                      'Añadir una segunda antena receptora',
                      'Adding a second receive antenna',
                    ),
                    right: true,
                    reply: t(
                      r`Una segunda antena multiplica la SNR efectiva por unas 14.8 veces (14.1 veces bajo la aproximación de corte pequeño), superando un aumento de potencia de 10 veces sin gastar energía extra en transmisión.`,
                      r`A second antenna multiplies the effective SNR by about 14.8× (14.1× under the small-outage approximation), beating a 10× power increase without extra transmit energy.`,
                    ),
                  },
                  {
                    text: t(
                      'Multiplicar la potencia transmitida por 10',
                      'Increasing transmit power by 10×',
                    ),
                    reply: t(
                      r`A SNR baja, $C_\varepsilon$ crece linealmente con $\gamma F_\beta^{-1}(\varepsilon)$. Multiplicar la potencia por 10 da una ganancia de 10 veces; una segunda antena aporta unas 14.8 veces.`,
                      r`At low SNR, $C_\varepsilon$ scales linearly with $\gamma F_\beta^{-1}(\varepsilon)$. 10× power gives a 10× gain; a second antenna gives roughly a 14.8× gain.`,
                    ),
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'inversion',
          title: t('Inversión de canal', 'Channel inversion'),
          body: (
            <>
              <P>
                {t(
                  r`Con CSIT, el transmisor puede escalar la potencia por $1/\beta$ para mantener constante la SNR recibida en cada desvanecimiento, eliminando el corte por completo y permitiendo usar un código AWGN estándar. El presupuesto medio de potencia fija la SNR sostenible:`,
                  r`With CSIT, the transmitter can scale power by $1/\beta$ to hold the received SNR constant across every fade, eliminating outage altogether and letting the link use a standard AWGN code. The average power budget determines the maintainable SNR:`,
                )}
              </P>
              <Result
                name={t(
                  'Capacidad sin corte (inversión de canal)',
                  'Zero-outage capacity (channel inversion)',
                )}
                tex={r`C=\log_2\!\left(1+\frac{\gamma}{\E[1/\beta]}\right)=\log_2\!\big(1+(K-1)\gamma\big)`}
                when={t(
                  r`La segunda forma vale para $K$ ramas Rayleigh i.i.d. con MRC, donde $\E[1/\beta]=\frac{1}{K-1}$. Para $K=1$, $\E[1/\beta]=\infty$ y la capacidad sin corte es 0.`,
                  r`The second form holds for $K$ i.i.d. Rayleigh branches with MRC, where $\E[1/\beta]=\frac{1}{K-1}$. For $K=1$, $\E[1/\beta]=\infty$ and zero-outage capacity is 0.`,
                )}
              />
              <InversionFigure />
              <P>
                {t(
                  r`La inversión cuesta exactamente una antena de ganancia por agrupación ($K-1$ en lugar de $K$): lo cuesta todo cuando $K=1$ y resulta despreciable cuando $K$ es grande. En la práctica los amplificadores limitan la potencia de pico, así que los desvanecimientos extremos siguen causando algún corte ocasional.`,
                  r`Inversion costs exactly one antenna of array gain ($K-1$ instead of $K$): everything when $K=1$, and negligible when $K$ is large. Practical power amplifiers cap peak transmit power, so extreme deep fades still cause occasional outages.`,
                )}
              </P>
              <Derivation
                title={t(
                  r`Cálculo de $\E[1/\beta]$`,
                  r`Evaluating $\E[1/\beta]$`,
                )}
                steps={[
                  {
                    say: t(
                      r`Integramos $1/\beta$ con la densidad Erlang-$K$.`,
                      r`Integrate $1/\beta$ against the Erlang-$K$ density.`,
                    ),
                    tex: r`\E\!\left[\frac1\beta\right]=\int_0^\infty\frac{\beta^{K-2}e^{-\beta}}{(K-1)!}\,d\beta`,
                  },
                  {
                    say: t(
                      r`Para $K\ge2$, $\int_0^\infty\beta^{K-2}e^{-\beta}\,d\beta=(K-2)!$.`,
                      r`For $K\ge2$, $\int_0^\infty\beta^{K-2}e^{-\beta}\,d\beta=(K-2)!$.`,
                    ),
                    tex: r`\E\!\left[\frac1\beta\right]=\frac{(K-2)!}{(K-1)!}=\frac1{K-1}`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'hardening',
          title: t(
            'Agrupaciones grandes y endurecimiento',
            'Large arrays and channel hardening',
          ),
          body: (
            <>
              <P>
                {t(
                  r`A medida que crece el número de antenas $K$, la ley de los grandes números produce dos límites:`,
                  r`As the number of antennas $K$ grows, the law of large numbers yields two limits:`,
                )}
              </P>
              <List
                items={[
                  t(
                    r`**Endurecimiento del canal:** $\frac1K\|\mathbf h\|^2\to1$, por lo que las fluctuaciones del desvanecimiento se promedian.`,
                    r`**Channel hardening:** $\frac1K\|\mathbf h\|^2\to1$, so fading fluctuations average out.`,
                  ),
                  t(
                    r`**Propagación favorable:** $\frac1K\mathbf h_1^H\mathbf h_2\to0$, de modo que los canales de usuarios independientes se vuelven casi ortogonales y basta con MRC para separarlos.`,
                    r`**Favorable propagation:** $\frac1K\mathbf h_1^H\mathbf h_2\to0$, so independent users' channels become nearly orthogonal and plain MRC separates them.`,
                  ),
                ]}
              />
              <HardeningFigure />
              <P>
                {t(
                  r`Una agrupación grande intercambia ganancia de potencia por fiabilidad. Apuntar a la tasa AWGN de una antena reduce el corte por debajo de $1/K!$; apuntar a una ganancia de potencia de $\sqrt K$ mantiene el corte por debajo de $K^{K/2}/K!$, que también tiende a cero; apuntar a toda la ganancia de potencia $K\times$ deja aproximadamente la mitad de los paquetes en corte sea cual sea $K$.`,
                  r`A large array trades power gain against reliability. Targeting the single-antenna AWGN rate pushes outage below $1/K!$; targeting a $\sqrt K$ power gain keeps outage below $K^{K/2}/K!$, which still vanishes; targeting the full $K\times$ power gain leaves roughly half of all packets in outage regardless of $K$.`,
                )}
              </P>
              <P>
                {t(
                  r`En MIMO con $K_T$ fijo y $K_R$ grande sobre desvanecimiento Rayleigh i.i.d., $\frac1{K_R}\mathbf H^H\mathbf H\to\mathbf I$. Todos los valores singulares convergen al mismo tamaño relativo, así que repartir la potencia por igual entre las antenas transmisoras se acerca a la capacidad incluso sin CSIT.`,
                  r`For MIMO with fixed $K_T$ and growing $K_R$ over i.i.d. Rayleigh fading, $\frac1{K_R}\mathbf H^H\mathbf H\to\mathbf I$. All singular values converge to the same relative size, so equal power across transmit antennas approaches capacity even without CSIT.`,
                )}
              </P>
            </>
          ),
        },
      ]}
    />
  )
}
