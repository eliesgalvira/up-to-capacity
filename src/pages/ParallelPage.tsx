import { Ask, Derivation, Result, Slip } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import {
  DegreesFigure,
  MimoFigure,
  WaterfillFigure,
} from '@/figures/parallel.tsx'
import { useLocale } from '@/lib/locale-context.ts'

const r = String.raw

export function ParallelPage() {
  const { t } = useLocale()
  return (
    <Lesson
      lead={t(
        'Las subportadoras OFDM, las agrupaciones de antenas y las ranuras temporales con desvanecimiento se comportan como canales gaussianos paralelos que comparten un único presupuesto de potencia.',
        'OFDM subcarriers, antenna arrays, and fading time slots all act as parallel Gaussian channels sharing one power budget.',
      )}
      sections={[
        {
          id: 'sum',
          title: t(
            'Canales paralelos y grados de libertad',
            'Parallel channels and degrees of freedom',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Dados $K$ canales complejos $Y_i=h_iX_i+W_i$ con ruido gaussiano independiente, entradas gaussianas independientes maximizan la tasa total:`,
                  r`Given $K$ complex channels $Y_i=h_iX_i+W_i$ with independent Gaussian noise, independent Gaussian inputs maximize the total rate:`,
                )}
              </P>
              <Eq>{r`C=\sum_{i=1}^K\log_2(1+g_iP_i),\qquad g_i=\frac{|h_i|^2}{N_0},\qquad \sum_iP_i\le P`}</Eq>
              <P>
                {t(
                  r`Cuando los $K$ canales tienen la misma ganancia, repartir la potencia por igual es óptimo y da $K\log_2(1+\SNR/K)$. Añadir canales aumenta la capacidad porque el logaritmo tiene su mayor pendiente cerca de cero: repartir la potencia entre más canales mantiene a cada uno en la zona de pendiente alta. Tanto $K$ como el ancho de banda $B$ ([lección 5](/gaussian#bandwidth)) cuentan **grados de libertad**.`,
                  r`When all $K$ channels have equal gain, equal power allocation is optimal, giving $K\log_2(1+\SNR/K)$. Adding channels raises capacity because the logarithm is steepest near zero: spreading power across more channels keeps each one in the high-slope region. Both $K$ and bandwidth $B$ ([lesson 5](/gaussian#bandwidth)) count **degrees of freedom**.`,
                )}
              </P>
              <DegreesFigure />
            </>
          ),
        },
        {
          id: 'water',
          title: t('Llenado de agua', 'Water-filling'),
          body: (
            <>
              <P>
                {t(
                  r`Cuando las ganancias difieren, representa cada canal como un recipiente con altura de fondo $1/g_i$ (los canales más fuertes tienen fondos más bajos). Al verter la potencia total $P$ en el recipiente, esta llena primero los fondos más bajos hasta un nivel común $\nu$; este método se conoce como **llenado de agua** (*water-filling*).`,
                  r`When channel gains differ, plot each channel as a vessel with floor height $1/g_i$ (stronger channels have lower floors). Pour total power $P$ into the vessel; it fills the lowest floors first up to a common water level $\nu$.`,
                )}
              </P>
              <Result
                name={t('Llenado de agua', 'Water-filling')}
                tex={r`P_i=\left(\nu-\frac1{g_i}\right)^{\!+},\qquad \sum_iP_i=P`}
                when={t(
                  r`$(x)^+=\max(x,0)$. Todo canal con $1/g_i\ge\nu$ recibe potencia nula.`,
                  r`$(x)^+=\max(x,0)$. Any channel with $1/g_i\ge\nu$ receives zero power.`,
                )}
              />
              <WaterfillFigure />
              <P>
                {t(
                  r`A potencia total alta, el reparto uniforme casi iguala al llenado de agua. A potencia muy baja, concentrar toda la potencia en el canal más fuerte casi lo iguala. El llenado de agua marca la mayor diferencia a SNR intermedia, cuando las ganancias varían mucho.`,
                  r`At high total power, equal allocation nearly matches water-filling. At very low power, putting all power into the strongest channel nearly matches it. Water-filling matters most at intermediate SNR when channel gains differ widely.`,
                )}
              </P>
              <Derivation
                title={t(
                  'Por qué el nivel óptimo es horizontal',
                  'Why the optimal level is flat',
                )}
                steps={[
                  {
                    say: t(
                      r`Desplazar un pequeño incremento de potencia entre dos canales activos no mejora la tasa suma cuando sus ganancias marginales coinciden:`,
                      r`Moving a small increment of power between two active channels cannot improve the sum rate when their marginal gains match:`,
                    ),
                    tex: r`\frac{\partial}{\partial P_i}\log_2(1+g_iP_i)=\frac{1}{\ln2}\cdot\frac{1}{1/g_i+P_i}`,
                  },
                  {
                    say: t(
                      r`Igualar derivadas exige $1/g_i+P_i=\nu$ en cada canal activo.`,
                      r`Equal derivatives require $1/g_i+P_i=\nu$ on every active channel.`,
                    ),
                  },
                  {
                    say: t(
                      r`Si $1/g_i>\nu$, el canal $i$ tiene una derivada menor incluso en $P_i=0$, así que no recibe potencia.`,
                      r`If $1/g_i>\nu$, channel $i$ has a smaller derivative even at $P_i=0$, so it gets no power.`,
                    ),
                  },
                ]}
              />
              <P>
                {t(
                  r`**Cálculo a mano.** Ordena los fondos $1/g_1 \le \dots \le 1/g_K$. Supón que están activos los $k$ mejores canales y calcula`,
                  r`**Computing by hand.** Sort the floors $1/g_1 \le \dots \le 1/g_K$. Assume the best $k$ channels are active and compute`,
                )}
              </P>
              <Eq>{r`\nu=\frac1k\Big(P+\sum_{i=1}^{k}\frac1{g_i}\Big)`}</Eq>
              <P>
                {t(
                  r`Empieza con $k=K$. Si $\nu \le 1/g_k$, descarta el canal $k$ y recalcula con $k-1$ hasta que $\nu > 1/g_k$.`,
                  r`Start with $k=K$. If $\nu \le 1/g_k$, drop channel $k$ and recompute with $k-1$ until $\nu > 1/g_k$.`,
                )}
              </P>
              <P>
                {t(
                  r`**Ejemplo:** fondos 1, 2 y 5 con $P=3$. Probar $k=3$ da $\nu=(3+8)/3=3.67<5$, así que descartamos el canal 3. Probar $k=2$ da $\nu=(3+3)/2=3$, que supera ambos fondos restantes y da las potencias $P_1=2$, $P_2=1$ y $P_3=0$.`,
                  r`**Example:** floors 1, 2, 5 with $P=3$. Trying $k=3$ gives $\nu=(3+8)/3=3.67<5$, so drop channel 3. Trying $k=2$ gives $\nu=(3+3)/2=3$, which exceeds both remaining floors, yielding powers $P_1=2$, $P_2=1$, $P_3=0$.`,
                )}
              </P>
              <Slip>
                {t(
                  r`El llenado de agua asigna *más* potencia a los canales más fuertes para maximizar la tasa total. Reforzar los canales débiles para mantener una SNR constante es la [inversión de canal](/diversity#inversion), que persigue un objetivo distinto.`,
                  r`Water-filling allocates *more* power to stronger channels to maximize total rate. Boosting weak channels to hold a constant SNR is [channel inversion](/diversity#inversion), which has a different objective.`,
                )}
              </Slip>
            </>
          ),
        },
        {
          id: 'svd',
          title: t(
            'MIMO mediante descomposición SVD',
            'MIMO via singular value decomposition',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Con $K_T$ antenas transmisoras y $K_R$ receptoras, el canal es una matriz $\mathbf y=\mathbf H\mathbf x+\mathbf w$ donde cada antena receptora capta una mezcla de todas las transmisoras. Geométricamente, $\mathbf H$ transforma la esfera unidad de vectores transmitidos en un elipsoide en el receptor. La descomposición en valores singulares $\mathbf H=\mathbf U\mathbf S\mathbf V^H$ alinea los ejes: transmitir $\mathbf x=\mathbf V\mathbf x'$ y proyectar la salida con $\mathbf U^H$ desacopla la matriz en canales escalares independientes:`,
                  r`With $K_T$ transmit and $K_R$ receive antennas, the channel is a matrix $\mathbf y=\mathbf H\mathbf x+\mathbf w$ where every receive antenna sees a mixture of all transmit antennas. Geometrically, $\mathbf H$ maps the unit sphere of transmit vectors to an ellipsoid at the receiver. The singular value decomposition $\mathbf H=\mathbf U\mathbf S\mathbf V^H$ aligns the axes: transmitting $\mathbf x=\mathbf V\mathbf x'$ and projecting the output with $\mathbf U^H$ decouples the matrix into independent scalar channels:`,
                )}
              </P>
              <Eq>{r`y'_i=\sigma_i\,x'_i+w'_i,\qquad i=1,\dots,\min(K_T,K_R)`}</Eq>
              <P>
                {t(
                  r`Las rotaciones unitarias preservan tanto la potencia de señal como la estadística del ruido blanco, dejando canales paralelos con ganancias $\sigma_i^2/N_0$.`,
                  r`Unitary rotations preserve both signal power and white noise statistics, leaving parallel channels with gains $\sigma_i^2/N_0$.`,
                )}
              </P>
              <Result
                name={t(
                  'Capacidad MIMO (CSIT + CSIR)',
                  'MIMO capacity (CSIT + CSIR)',
                )}
                tex={r`C=\sum_i\log_2\!\left(1+\frac{\sigma_i^2P_i}{N_0}\right),\qquad \sum_i\sigma_i^2=\sum_{j,k}|h_{jk}|^2`}
                when={t(
                  r`Las potencias óptimas $P_i$ salen del llenado de agua sobre las ganancias de valores singulares $\sigma_i^2/N_0$.`,
                  r`Optimal powers $P_i$ come from water-filling over the singular-value gains $\sigma_i^2/N_0$.`,
                )}
              />
              <Result
                name={t(
                  'Capacidad MIMO (solo CSIR)',
                  'MIMO capacity (CSIR only)',
                )}
                tex={r`C=\sum_i\log_2\!\left(1+\frac{\sigma_i^2}{K_T}\frac{P}{N_0}\right)`}
                when={t(
                  r`Sin conocimiento del canal en transmisión, el transmisor emite flujos gaussianos independientes de potencia $P/K_T$ por cada antena. De forma equivalente, $C=\log_2\det\big(\mathbf I+\frac{P}{K_TN_0}\mathbf H\mathbf H^H\big)$.`,
                  r`Without transmit channel knowledge, the transmitter sends independent Gaussian streams of power $P/K_T$ from each antenna. Equivalently, $C=\log_2\det\big(\mathbf I+\frac{P}{K_TN_0}\mathbf H\mathbf H^H\big)$.`,
                )}
              />
              <P>
                {t(
                  r`Sin CSIT, la potencia se reparte por igual entre las $K_T$ direcciones, incluidas las débiles. Con una sola antena receptora esto pierde un factor $K_T$ en potencia; a SNR alta y rango completo ($K_R\ge K_T$), el reparto uniforme ya queda cerca del llenado de agua.`,
                  r`Without CSIT, power splits equally across all $K_T$ directions, even weak ones. With a single receive antenna this loses a factor of $K_T$ in power; at high SNR with full rank ($K_R\ge K_T$), equal power is already close to water-filling.`,
                )}
              </P>
              <MimoFigure />
              <Ask
                question={t(
                  r`Fija $h_{12}=1$, $h_{21}=1$, $h_{22}=1$ (con $h_{11}=1$). ¿Qué les ocurre a los dos flujos?`,
                  r`Set $h_{12}=1$, $h_{21}=1$, $h_{22}=1$ (with $h_{11}=1$). What happens to the two streams?`,
                )}
                options={[
                  {
                    text: t(
                      'Solo sobrevive un flujo.',
                      'Only one stream survives.',
                    ),
                    right: true,
                    reply: t(
                      r`Ambas antenas receptoras observan exactamente la misma suma de entradas. La matriz tiene rango 1 con $\sigma_1=2$ y $\sigma_2=0$: una ganancia de potencia 4× en un flujo y ganancia nula en el segundo.`,
                      r`Both receive antennas observe the exact same sum of inputs. The matrix has rank 1 with $\sigma_1=2$ and $\sigma_2=0$: a 4× power gain on one stream and zero gain on the second.`,
                    ),
                  },
                  {
                    text: t(
                      'Ambos flujos tienen la misma ganancia.',
                      'Both streams have equal gain.',
                    ),
                    reply: t(
                      r`Tener valores singulares iguales exige columnas ortogonales, como $h_{12}=1$, $h_{21}=-1$, $h_{22}=1$.`,
                      r`Equal singular values require orthogonal columns, such as $h_{12}=1$, $h_{21}=-1$, $h_{22}=1$.`,
                    ),
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'single-side',
          title: t(
            'Varias antenas en un extremo (SIMO y MISO)',
            'Multiple antennas on one side (SIMO and MISO)',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Con una sola antena en uno de los extremos, $\mathbf H$ es un vector $\mathbf h$, lo que deja un único flujo espacial con ganancia $\sigma_1^2=\|\mathbf h\|^2=\sum_i|h_i|^2$:`,
                  r`With one antenna at either end, $\mathbf H$ is a vector $\mathbf h$, leaving a single spatial stream with gain $\sigma_1^2=\|\mathbf h\|^2=\sum_i|h_i|^2$:`,
                )}
              </P>
              <Eq>{r`C=\log_2\!\left(1+\|\mathbf h\|^2\frac{P}{N_0}\right)`}</Eq>
              <List
                items={[
                  t(
                    r`**SIMO (varias antenas receptoras).** Combinar con los pesos $\mathbf h^H/\|\mathbf h\|$ es la **combinación de máxima razón (MRC)**, que alinea fases y pondera cada rama según su amplitud.`,
                    r`**SIMO (multiple receive antennas).** Combining with weights $\mathbf h^H/\|\mathbf h\|$ is **maximal ratio combining (MRC)**, which aligns phases and weights each branch by its amplitude.`,
                  ),
                  t(
                    r`**MISO (varias antenas transmisoras).** Transmitir $\mathbf x=\frac{\mathbf h^*}{\|\mathbf h\|}\,x$ es la **transmisión de máxima razón (MRT)**, una conformación de haz que enfoca las ondas en fase en el receptor. Requiere CSIT.`,
                    r`**MISO (multiple transmit antennas).** Transmitting $\mathbf x=\frac{\mathbf h^*}{\|\mathbf h\|}\,x$ is **maximal ratio transmission (MRT)**, focusing the waves in phase at the receiver. It requires CSIT.`,
                  ),
                ]}
              />
              <P>
                {t(
                  r`Ambos esquemas aportan ganancia de potencia de agrupación, desplazando la curva de capacidad hacia la izquierda en SNR sin cambiar su pendiente a SNR alta. Obtener flujos paralelos adicionales exige múltiples antenas en ambos extremos.`,
                  r`Both schemes deliver array power gain, shifting the capacity curve left in SNR without changing its high-SNR slope. Gaining extra parallel streams requires multiple antennas at both ends.`,
                )}
              </P>
              <Derivation
                title={t(
                  'Optimalidad de los pesos MRC',
                  'Optimality of MRC weights',
                )}
                steps={[
                  {
                    say: t(
                      r`Combinar el vector recibido con unos pesos cualesquiera $\mathbf g$ produce $\mathbf g^H\mathbf h\,x+\mathbf g^H\mathbf w$ con SNR:`,
                      r`Combining the receive vector with any weights $\mathbf g$ produces $\mathbf g^H\mathbf h\,x+\mathbf g^H\mathbf w$ with SNR:`,
                    ),
                    tex: r`\SNR=\frac{|\mathbf g^H\mathbf h|^2}{\|\mathbf g\|^2}\cdot\frac{P}{N_0}`,
                  },
                  {
                    say: t(
                      r`Por Cauchy-Schwarz, esto se maximiza cuando $\mathbf g$ es paralelo a $\mathbf h$.`,
                      r`By Cauchy-Schwarz, this is maximized when $\mathbf g$ is parallel to $\mathbf h$.`,
                    ),
                    tex: r`\frac{|\mathbf g^H\mathbf h|^2}{\|\mathbf g\|^2}\le\|\mathbf h\|^2`,
                  },
                ]}
              />
            </>
          ),
        },
      ]}
    />
  )
}
