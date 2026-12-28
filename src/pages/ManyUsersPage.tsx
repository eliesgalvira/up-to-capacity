import { Ask, Derivation, Result, Slip } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import {
  BestUserFigure,
  OnOffFigure,
  SchedulerFigure,
  SumCapacityFigure,
} from '@/figures/multiuser.tsx'
import { useLocale } from '@/lib/locale-context.ts'

const r = String.raw

export function ManyUsersPage() {
  const { t } = useLocale()
  return (
    <Lesson
      lead={t(
        'En un enlace único con potencia constante, el desvanecimiento reduce la capacidad. En una celda con muchos usuarios que se desvanecen de forma independiente, casi siempre hay alguno con un canal fuerte, lo que convierte el desvanecimiento en una fuente de ganancia.',
        'On a single constant-power link, fading lowers capacity. In a cell with many independently fading users, someone almost always has a strong channel, turning fading into a source of gain.',
      )}
      sections={[
        {
          id: 'no-csit',
          title: t('Enlace ascendente sin CSIT', 'Fading uplink without CSIT'),
          body: (
            <>
              <P>
                {t(
                  r`Supongamos que $K$ usuarios con desvanecimiento Rayleigh i.i.d. transmiten de forma continua con potencia $P$ cada uno y la estación base los decodifica conjuntamente. La capacidad suma ergódica promedia sobre la suma de sus energías de canal:`,
                  r`Suppose $K$ users with i.i.d. Rayleigh fading transmit continuously at power $P$ each, and the base station decodes them jointly. The ergodic sum capacity averages over the sum of their channel energies:`,
                )}
              </P>
              <Eq>{r`C_{\text{sum}}=\E\left[\log_2\!\left(1+\frac{P}{N_0}\sum_{k=1}^K|h_k|^2\right)\right]`}</Eq>
              <P>
                {t(
                  r`Matemáticamente coincide con MRC de $K$ ramas en recepción de la [lección 9](/fast-fading#ergodic). Aplican las mismas cotas: la capacidad suma queda entre las tasas suma sin desvanecimiento de $K-1$ y $K$ usuarios, por lo que el desvanecimiento se promedia al crecer $K$.`,
                  r`Mathematically, this matches $K$-branch receive MRC in [lesson 9](/fast-fading#ergodic). The same bounds apply: sum capacity sits between the non-fading sum rates of $K-1$ and $K$ users, so fading averages out as $K$ grows.`,
                )}
              </P>
              <P>
                {t(
                  r`Bajo FDMA, cada usuario ocupa su propia subbanda y sufre el desvanecimiento en solitario, perdiendo el promediado entre usuarios:`,
                  r`Under FDMA, each user occupies its own subband and fades alone, losing the averaging across users:`,
                )}
              </P>
              <Eq>{r`C_{\text{FDMA}}=\E\left[\log_2\!\left(1+\frac{KP}{N_0}|h|^2\right)\right]<C_{\text{sum}}\quad(K\ge2)`}</Eq>
              <Slip>
                {t(
                  r`En un enlace ascendente AWGN, FDMA con igual ancho de banda es óptimo en tasa suma para usuarios simétricos. En desvanecimiento rápido, FDMA es estrictamente subóptimo para todo $K\ge 2$ incluso cuando los usuarios tienen estadísticas idénticas.`,
                  r`In an AWGN uplink, equal-bandwidth FDMA is sum-optimal for symmetric users. In fast fading, FDMA is strictly suboptimal for all $K\ge 2$ even when users have identical statistics.`,
                )}
              </Slip>
            </>
          ),
        },
        {
          id: 'best-user',
          title: t(
            'Planificación oportunista y diversidad multiusuario',
            'Opportunistic scheduling and multiuser diversity',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Con CSIT en cada usuario, la capacidad suma instantánea depende de la potencia recibida total $\sum_k P_k|h_k|^2$. Para cualquier presupuesto de potencia transmitida en una ranura dada, la potencia recibida se maximiza asignándola entera al único usuario con mayor $|h_k|^2$.`,
                  r`With CSIT at every user, instantaneous sum capacity depends on total received power $\sum_k P_k|h_k|^2$. For any total transmit power budget at a given slot, received power is maximized by assigning all of it to the single user with the largest $|h_k|^2$.`,
                )}
              </P>
              <Result
                name={t(
                  'Capacidad suma oportunista',
                  'Opportunistic sum capacity',
                )}
                tex={r`C_{\text{sum}}=\E\left[\log_2\!\left(1+\frac{P(\beta_{\max})\,\beta_{\max}}{N_0}\right)\right],\qquad P(\beta_{\max})=\Big(\nu-\frac{N_0}{\beta_{\max}}\Big)^{\!+}`}
                when={t(
                  r`$\beta_{\max}=\max_k|h_k|^2$. Por simetría, cada usuario sigue promediando potencia $P$, lo que da una potencia media total $KP$.`,
                  r`$\beta_{\max}=\max_k|h_k|^2$. By symmetry each user still averages power $P$, giving total average power $KP$.`,
                )}
              />
              <P>
                {t(
                  r`El máximo de $K$ exponenciales de media igual a 1 tiene esperanza $H_K=1+\frac12+\dots+\frac1K\approx\ln K+0.58$. Crece logarítmicamente con $K$ y rara vez cae cerca de cero.`,
                  r`The maximum of $K$ unit-mean exponentials has mean $H_K=1+\frac12+\dots+\frac1K\approx\ln K+0.58$. It grows logarithmically with $K$ and rarely falls near zero.`,
                )}
              </P>
              <BestUserFigure />
              <P>
                {t(
                  r`Esta ganancia es la **diversidad multiusuario**. Mientras que la diversidad de antenas (lección 8) solo mitiga las pérdidas por desvanecimiento, la planificación oportunista aprovecha los picos del canal para superar la capacidad AWGN sin desvanecimiento.`,
                  r`This gain is **multiuser diversity**. Whereas antenna diversity (lesson 8) only mitigates fading losses, opportunistic scheduling exploits fading peaks to exceed the non-fading AWGN capacity.`,
                )}
              </P>
              <SumCapacityFigure />
              <Ask
                question={t(
                  r`Con una SNR media total $KP/N_0 = 0$ dB y 16 usuarios, ¿qué sistema alcanza la mayor tasa suma?`,
                  r`At total mean SNR $KP/N_0 = 0$ dB with 16 users, which system achieves the highest sum rate?`,
                )}
                options={[
                  {
                    text: t(
                      'Desvanecimiento Rayleigh con CSIT (transmite el mejor usuario)',
                      'Rayleigh fading with CSIT (best user transmits)',
                    ),
                    right: true,
                    reply: t(
                      r`Planificar al usuario más fuerte logra 2.08 b/s/Hz a 0 dB con 16 usuarios, frente a 1.00 b/s/Hz en AWGN.`,
                      r`Scheduling the strongest user gives 2.08 b/s/Hz at 0 dB with 16 users, compared with 1.00 b/s/Hz for AWGN.`,
                    ),
                  },
                  {
                    text: t(
                      'Canal AWGN sin desvanecimiento',
                      'Non-fading AWGN channel',
                    ),
                    reply: t(
                      r`AWGN solo es cota superior sin CSIT. Con CSIT, los picos independientes del desvanecimiento superan la ganancia constante igual a 1.`,
                      r`AWGN is an upper bound only without CSIT. With CSIT, independent fading peaks exceed the constant gain of 1.`,
                    ),
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'on-off',
          title: t('El modelo de canal ON/OFF', 'The ON/OFF channel model'),
          body: (
            <>
              <P>
                {t(
                  r`Como ejemplo con expresión cerrada, supongamos que cada usuario está independientemente ON ($|h|^2=1$) con probabilidad $p$ y OFF ($|h|^2=0$) en caso contrario. Planificar a cualquier usuario en ON mantiene activa la celda siempre que al menos uno esté en ON, una fracción $a=1-(1-p)^K$ del tiempo, concentrando el presupuesto medio de potencia en las ranuras activas:`,
                  r`For a closed-form example, assume each user is independently ON ($|h|^2=1$) with probability $p$ and OFF ($|h|^2=0$) otherwise. Scheduling any ON user keeps the cell active whenever at least one user is ON, a fraction $a=1-(1-p)^K$ of the time, concentrating the average power budget into active slots:`,
                )}
              </P>
              <Result
                name={t(
                  'Capacidad oportunista ON/OFF',
                  'ON/OFF opportunistic capacity',
                )}
                tex={r`C_{\text{sum}}=a\log_2\!\left(1+\frac{KP}{a\,N_0}\right),\qquad a=1-(1-p)^K`}
                when={t(
                  r`FDMA produce la misma expresión con $a=p$, independiente de $K$ a potencia total $KP$ fija.`,
                  r`FDMA yields the same expression with $a=p$, independent of $K$ at fixed total power $KP$.`,
                )}
              />
              <OnOffFigure />
              <Derivation
                title={t(
                  'Escalado de potencia en ranuras activas',
                  'Active-slot power scaling',
                )}
                steps={[
                  {
                    say: t(
                      r`Por simetría, cada uno de los $K$ usuarios transmite una fracción $a/K$ del tiempo.`,
                      r`By symmetry, each of the $K$ users transmits a fraction $a/K$ of the time.`,
                    ),
                  },
                  {
                    say: t(
                      r`Para mantener potencia media $P$, un usuario planificado transmite a potencia de pico $P'$:`,
                      r`To maintain average power $P$, a scheduled user transmits at peak power $P'$:`,
                    ),
                    tex: r`\frac aK P'=P\;\Rightarrow\;P'=\frac{KP}{a}`,
                  },
                  {
                    say: t(
                      r`La celda cursa $\log_2(1+P'/N_0)$ durante una fracción $a$ de las ranuras.`,
                      r`The cell carries $\log_2(1+P'/N_0)$ during fraction $a$ of the slots.`,
                    ),
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'fairness',
          title: t(
            'Planificación proporcionalmente justa',
            'Proportional fair scheduling',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Cuando los usuarios tienen SNR medias desiguales, elegir siempre la mayor tasa instantánea deja sin servicio a los usuarios del borde de la celda. La planificación **proporcionalmente justa** (*proportional fair*) normaliza la tasa instantánea $R_k[n]$ de cada usuario por su caudal medio móvil $T_k[n]$:`,
                  r`When users have unequal average SNRs, always picking the highest instantaneous rate starves cell-edge users. **Proportional fair** scheduling normalizes each user's current rate $R_k[n]$ by its moving average throughput $T_k[n]$:`,
                )}
              </P>
              <Eq>{r`k^*[n]=\arg\max_k\frac{R_k[n]}{T_k[n]}`}</Eq>
              <P>
                {t(
                  r`Cada usuario recibe servicio cuando su canal está fuerte respecto a su propia media. La ventana de promediado controla cuánto espera un usuario hasta encontrar un pico favorable.`,
                  r`Each user is served when its channel is strong relative to its own average. The averaging window controls how long a user waits for a favorable peak.`,
                )}
              </P>
              <SchedulerFigure />
              <P>
                {t(
                  'En la práctica, la diversidad multiusuario requiere tres condiciones:',
                  'Multiuser diversity requires three conditions in practice:',
                )}
              </P>
              <List
                items={[
                  t(
                    'Los canales varían lo bastante rápido dentro del margen de retardo de los usuarios como para alcanzar picos.',
                    "Channels vary fast enough within users' delay budgets to hit peaks.",
                  ),
                  t(
                    'La realimentación del estado del canal llega antes de que el canal cambie.',
                    'Channel-state feedback arrives before the channel changes.',
                  ),
                  t(
                    'Hay suficientes usuarios con desvanecimientos independientes.',
                    'Enough users fade independently.',
                  ),
                ]}
              />
            </>
          ),
        },
        {
          id: 'end',
          title: t('Resumen', 'Summary'),
          body: (
            <>
              <P>
                {t(
                  r`Cada fórmula de capacidad desde la [lección 5](/gaussian) en adelante aplica $\log_2(1+\SNR)$ a un conjunto de canales paralelos: subportadoras en frecuencia, modos singulares MIMO, estados de desvanecimiento o usuarios planificados. Analizar cualquier enlace inalámbrico se reduce a identificar los canales paralelos, qué sabe cada extremo sobre ellos y cómo se reparte la potencia entre ellos. Puedes practicar estas herramientas en la [colección de problemas](/problems).`,
                  r`Every capacity formula from [lesson 5](/gaussian) onward applies $\log_2(1+\SNR)$ to a set of parallel channels: frequency subcarriers, MIMO singular modes, fading states, or scheduled users. Analyzing any wireless link comes down to identifying the parallel channels, what each end knows about them, and how power is allocated across them. Practice applying these tools in the [problem set](/problems).`,
                )}
              </P>
            </>
          ),
        },
      ]}
    />
  )
}
