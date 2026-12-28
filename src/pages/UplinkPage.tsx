import { Ask, Derivation, Result, Slip } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import {
  CdmaFigure,
  SicOrderFigure,
  UplinkFigure,
} from '@/figures/multiuser.tsx'
import { useLocale } from '@/lib/locale-context.ts'

const r = String.raw

export function UplinkPage() {
  const { t } = useLocale()
  return (
    <Lesson
      lead={t(
        'En el enlace ascendente (*uplink*), varios móviles transmiten a la vez a una misma estación base en la misma banda. Aunque sus señales se suman en la antena receptora, la decodificación conjunta recupera todas a la capacidad suma completa.',
        'Multiple phones transmit simultaneously to one base station over the same band. Even though their signals add at the receive antenna, joint decoding recovers both at full sum capacity.',
      )}
      sections={[
        {
          id: 'region',
          title: t(
            'Región de capacidad para dos usuarios',
            'The two-user capacity region',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Con dos transmisores, la capacidad es una **región de capacidad** bidimensional: el conjunto de todos los pares de tasas $(R_1,R_2)$ alcanzables simultáneamente con probabilidad de error arbitrariamente pequeña. La región siempre es convexa porque la compartición en el tiempo entre dos puntos alcanzables logra cualquier punto del segmento que los une.`,
                  r`With two transmitters, capacity is a two-dimensional **capacity region**: the set of all rate pairs $(R_1,R_2)$ simultaneously achievable with vanishing error probability. The region is always convex because time sharing between any two achievable points achieves every point on the segment between them.`,
                )}
              </P>
              <P>
                {t(
                  r`Sean $S_1=P_1/N_0$ y $S_2=P_2/N_0$ las SNR recibidas. Ningún usuario puede superar su capacidad individual y juntos no pueden superar a un único transmisor con SNR recibida total $S_1+S_2$. Estas tres desigualdades resultan ser exactas:`,
                  r`Let $S_1=P_1/N_0$ and $S_2=P_2/N_0$ be the received SNRs. Neither user can exceed its single-user capacity, and together they cannot exceed a single transmitter with total received SNR $S_1+S_2$. These three inequalities turn out to be exact:`,
                )}
              </P>
              <Result
                name={t(
                  'Región de capacidad del enlace ascendente gaussiano (2 usuarios)',
                  'Two-user Gaussian uplink capacity region',
                )}
                tex={r`\begin{aligned}R_1&\le\log_2(1+S_1)\\R_2&\le\log_2(1+S_2)\\R_1+R_2&\le\log_2(1+S_1+S_2)\end{aligned}`}
                when={t(
                  'Usuarios independientes, ruido gaussiano blanco y una sola antena receptora.',
                  'Independent users, white Gaussian noise, single receive antenna.',
                )}
              />
              <UplinkFigure />
              <Result
                name={t(
                  'Tasa igual (simétrica) máxima',
                  'Maximum equal (symmetric) rate',
                )}
                tex={r`C_{\text{sym}}=\min\Big(\log_2(1+S_1),\;\log_2(1+S_2),\;\tfrac12\log_2(1+S_1+S_2)\Big)`}
                when={t(
                  r`Intersección de la diagonal $R_1=R_2$ con la frontera del pentágono.`,
                  r`Intersection of the diagonal $R_1=R_2$ with the boundary of the pentagon.`,
                )}
              />
              <P>
                {t(
                  r`Cuando ambos usuarios tienen una SNR parecida, la cota de tasa suma es activa y cada uno obtiene la mitad de la capacidad suma. Cuando uno es mucho más débil, su propio límite individual actúa primero: con $S_1=100$ y $S_2=3$, la tasa igual queda limitada a $\log_2 4=2$ b/s/Hz aunque la mitad de la capacidad suma sea 3.35 b/s/Hz, y el usuario 1 aún puede subir su tasa por encima de 2 sin perjudicar al usuario 2.`,
                  r`When both users have similar SNR, the sum-rate bound is active and each gets half the sum capacity. When one user is much weaker, its own solo limit binds first: for $S_1=100$ and $S_2=3$, the equal rate caps at $\log_2 4=2$ b/s/Hz even though half the sum capacity is 3.35 b/s/Hz, and user 1 can still increase its rate above 2 without affecting user 2.`,
                )}
              </P>
              <P>
                {t(
                  r`A SNR alta domina la interferencia y el pentágono se estrecha hacia un triángulo. A SNR baja domina el ruido y la región se abre hasta un rectángulo en el que los usuarios apenas se interfieren.`,
                  r`At high SNR, interference dominates and the pentagon tightens toward a triangle. At low SNR, noise dominates and the region opens into a rectangle where users barely interfere.`,
                )}
              </P>
            </>
          ),
        },
        {
          id: 'sic',
          title: t(
            'Cancelación sucesiva de interferencia (SIC)',
            'Successive interference cancellation (SIC)',
          ),
          body: (
            <>
              <P>
                {t(
                  r`El vértice B se alcanza mediante **SIC (cancelación sucesiva de interferencia)**: se decodifica el usuario 1 tratando al usuario 2 como ruido gaussiano, se reconstruye y se resta la señal del usuario 1, y a continuación se decodifica el usuario 2 libre de interferencia.`,
                  r`Corner B is achieved by **successive interference cancellation (SIC)**: decode user 1 while treating user 2 as Gaussian noise, reconstruct and subtract user 1's signal, then decode user 2 free of interference.`,
                )}
              </P>
              <Eq>{r`R_1=\log_2\!\left(1+\frac{S_1}{1+S_2}\right),\qquad R_2=\log_2(1+S_2)`}</Eq>
              <Derivation
                title={t(
                  'Por qué los vértices SIC alcanzan la frontera de tasa suma',
                  'Why SIC corners reach the sum-rate boundary',
                )}
                steps={[
                  {
                    say: t(
                      'Sumamos las dos tasas del vértice.',
                      'Add the two corner rates.',
                    ),
                    tex: r`\begin{aligned}R_1+R_2&=\log_2\frac{1+S_1+S_2}{1+S_2}+\log_2(1+S_2)\\&=\log_2(1+S_1+S_2)\end{aligned}`,
                  },
                  {
                    say: t(
                      r`La suma alcanza exactamente $\log_2(1+S_1+S_2)$. Invertir el orden de decodificación da el vértice A sobre el mismo segmento de tasa suma.`,
                      r`The sum hits $\log_2(1+S_1+S_2)$ exactly. Reversing the decoding order gives corner A on the same sum-rate edge.`,
                    ),
                  },
                ]}
              />
              <P>
                {t(
                  r`Con $K$ usuarios, cada subconjunto impone una cota de tasa suma y los $K!$ órdenes de decodificación generan los $K!$ vértices. Todos los vértices alcanzan la misma tasa suma; difieren en quién absorbe la interferencia.`,
                  r`With $K$ users, every subset has a sum-rate bound and the $K!$ decoding orders produce the $K!$ corner points. All corners achieve the same sum rate; they differ in who absorbs the interference.`,
                )}
              </P>
              <SicOrderFigure />
              <Result
                name={t(
                  'Orden justo de decodificación SIC',
                  'Fair SIC decoding order',
                )}
                tex={t(
                  r`\text{primero la señal más fuerte, al final la más débil}`,
                  r`\text{strongest received signal first, weakest last}`,
                )}
                when={t(
                  'Los usuarios fuertes toleran la interferencia de los débiles, mientras que el usuario más débil se decodifica el último a su tasa individual completa.',
                  'Strong users tolerate interference from weak ones, while the weakest user is decoded last at its full single-user rate.',
                )}
              />
              <Slip>
                {t(
                  r`El usuario que se decodifica *primero* sufre la interferencia de todos los demás. La ventaja está en ser decodificado *el último*, cuando todas las señales anteriores ya se han restado.`,
                  r`The user decoded *first* suffers interference from everyone else. Being decoded *last* is the advantage, because all prior signals have been subtracted.`,
                )}
              </Slip>
            </>
          ),
        },
        {
          id: 'edge',
          title: t(
            'Operación entre vértices',
            'Operating between corner points',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Todos los puntos del segmento AB alcanzan la tasa suma máxima. Dos métodos permiten llegar a los puntos interiores:`,
                  r`Every point along segment AB achieves maximum sum rate. Two methods reach interior points:`,
                )}
              </P>
              <List
                items={[
                  t(
                    r`**Compartición en el tiempo:** alternar entre los órdenes de decodificación A y B en la proporción de tiempo deseada.`,
                    r`**Time sharing:** alternate between decoding orders A and B in the desired time ratio.`,
                  ),
                  t(
                    r`**División de tasa** (*rate splitting*): el usuario 1 reparte su potencia en dos palabras código independientes (fracciones $\theta$ y $1-\theta$). El receptor decodifica la capa 1, luego al usuario 2 y después la capa 2, recorriendo de forma continua el segmento AB sin conmutar en el tiempo.`,
                    r`**Rate splitting:** user 1 splits its power into two independent codewords (shares $\theta$ and $1-\theta$). The receiver decodes layer 1, then user 2, then layer 2, sweeping continuously along AB with no time switching.`,
                  ),
                ]}
              />
              <Eq>{r`\begin{aligned}R_{11}&=\log_2\!\Big(1+\tfrac{\theta S_1}{1+(1-\theta)S_1+S_2}\Big)\\ R_2&=\log_2\!\Big(1+\tfrac{S_2}{1+(1-\theta)S_1}\Big)\\ R_{12}&=\log_2\!\big(1+(1-\theta)S_1\big)\\ R_1&=R_{11}+R_{12}\end{aligned}`}</Eq>
              <Ask
                question={t(
                  r`En división de tasa, ¿qué vértice produce $\theta=1$?`,
                  r`In rate splitting, which corner point does $\theta=1$ produce?`,
                )}
                options={[
                  {
                    text: t(
                      'Vértice B: el usuario 1 se decodifica primero y el usuario 2 no sufre interferencia.',
                      'Corner B: user 1 is decoded first and user 2 sees no interference.',
                    ),
                    right: true,
                    reply: t(
                      r`Con $\theta=1$, toda la potencia del usuario 1 va en la capa 1, que se decodifica antes del usuario 2.`,
                      r`At $\theta=1$, all of user 1's power sits in layer 1, decoded before user 2.`,
                    ),
                  },
                  {
                    text: t(
                      'Vértice A: el usuario 2 se decodifica primero.',
                      'Corner A: user 2 is decoded first.',
                    ),
                    reply: t(
                      r`El vértice A corresponde a $\theta=0$, que coloca toda la potencia del usuario 1 en la capa 2, tras el usuario 2.`,
                      r`Corner A corresponds to $\theta=0$, placing all of user 1's power in layer 2 after user 2.`,
                    ),
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'orthogonal',
          title: t('Acceso ortogonal (FDMA)', 'Orthogonal access (FDMA)'),
          body: (
            <>
              <P>
                {t(
                  r`En FDMA, el usuario 1 recibe una fracción $a$ del ancho de banda y concentra toda su potencia en ella, elevando su SNR en banda a $S_1/a$:`,
                  r`Under FDMA, user 1 gets bandwidth fraction $a$ and concentrates all its power inside it, boosting its in-band SNR to $S_1/a$:`,
                )}
              </P>
              <Eq>{r`R_1=a\log_2\!\left(1+\frac{S_1}{a}\right),\qquad R_2=(1-a)\log_2\!\left(1+\frac{S_2}{1-a}\right)`}</Eq>
              <P>
                {t(
                  r`La curva de FDMA queda dentro de la región de capacidad y toca el segmento de tasa suma en un único punto, aquel donde ambos usuarios tienen la misma SNR en banda:`,
                  r`The FDMA curve lies inside the capacity region and touches the sum-rate edge at a single point, where both users have equal in-band SNR:`,
                )}
              </P>
              <Result
                name={t(
                  'Reparto óptimo de ancho de banda en FDMA',
                  'Optimal FDMA bandwidth split',
                )}
                tex={r`a=\frac{S_1}{S_1+S_2}`}
                when={t(
                  'El ancho de banda debe ser proporcional a la potencia recibida para igualar la capacidad suma.',
                  'Bandwidth must be proportional to received power to match sum capacity.',
                )}
              />
              <P>
                {t(
                  r`Para usuarios con igual SNR, $a=\frac12$ es a la vez justo y óptimo en tasa suma. Cuando el usuario 1 es 20 dB más fuerte que el usuario 2, el FDMA óptimo en suma asigna al usuario 1 el 99% de la banda y deja sin servicio al usuario 2. SIC aporta su mayor ganancia cuando las potencias recibidas son asimétricas.`,
                  r`For equal-SNR users, $a=\frac12$ is both fair and sum-optimal. When user 1 is 20 dB stronger than user 2, sum-optimal FDMA gives user 1 99% of the band and starves user 2. SIC gains the most when received powers are asymmetric.`,
                )}
              </P>
            </>
          ),
        },
        {
          id: 'cdma',
          title: t(
            'Interferencia como ruido (CDMA)',
            'Treating interference as noise (CDMA)',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Si todos los usuarios comparten la banda y el receptor decodifica cada uno tratando al resto como ruido, una señal cercana intensa tapa a otra lejana y débil (el **problema cerca-lejos**), lo que obliga a un control de potencia estricto. Incluso con potencias recibidas iguales $P$, la tasa suma se satura cuando $K\to\infty$:`,
                  r`If all users share the band and the receiver decodes each user while treating all others as noise, a strong nearby signal drowns out a weak distant one (the **near-far problem**), forcing tight power control. Even with equal received powers $P$, the sum rate saturates as $K\to\infty$:`,
                )}
              </P>
              <Eq>{r`K\log_2\!\left(1+\frac{P}{N_0+(K-1)P}\right)\;\xrightarrow{K\to\infty}\;\log_2e\qquad(\approx1.44\ \text{b/s/Hz})`}</Eq>
              <CdmaFigure />
              <P>
                {t(
                  r`Con SIC, la tasa suma $\log_2(1+KP/N_0)$ crece logarítmicamente con $K$. Al tratar la interferencia como ruido, en cambio, la tasa suma converge a $\log_2 e\approx 1.44$ b/s/Hz cuando $K\to\infty$, aunque para $K$ pequeño y finito pueda superarla brevemente si la SNR por usuario es alta.`,
                  r`With SIC, the sum rate $\log_2(1+KP/N_0)$ grows logarithmically with $K$. Treating interference as noise instead causes the sum rate to converge to $\log_2 e\approx 1.44$ b/s/Hz as $K\to\infty$, even though small finite $K$ can briefly exceed it at high per-user SNR.`,
                )}
              </P>
            </>
          ),
        },
      ]}
    />
  )
}
