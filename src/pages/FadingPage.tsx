import { Ask, Derivation, Result, Slip, Table } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, P } from '@/components/Tex.tsx'
import {
  MultipathFigure,
  OutageCapacityFigure,
  RegimeFigure,
  TraceFigure,
} from '@/figures/fading.tsx'
import { useLocale } from '@/lib/locale-context.ts'

const r = String.raw

export function FadingPage() {
  const { t } = useLocale()
  return (
    <Lesson
      lead={t(
        'Desplazar un receptor media longitud de onda puede hacer caer la potencia recibida 20 dB o más. Incluso con una SNR media alta, la fiabilidad queda dominada por desvanecimientos profundos repentinos.',
        'Moving a receiver by half a wavelength can drop the signal power by 20 dB or more. Even when the average SNR is high, sudden deep fades dominate reliability.',
      )}
      sections={[
        {
          id: 'multipath',
          title: t(
            'Multitrayecto y ancho de banda de coherencia',
            'Multipath and coherence bandwidth',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Las ondas de radio llegan al receptor por múltiples trayectos reflejados con distintos retardos. En unas frecuencias se suman constructivamente y en otras se cancelan. La diferencia entre los tiempos de llegada, llamada **dispersión de retardo** $T_d$, fija lo rápido que varía la ganancia del canal en frecuencia. Dos frecuencias separadas menos que el **ancho de banda de coherencia** ven casi la misma ganancia:`,
                  r`Radio waves reach the receiver along multiple reflected paths with different delays. At some frequencies the paths add constructively; at others they cancel. The spread of arrival delays, the **delay spread** $T_d$, sets how fast the channel gain varies across frequency. Two frequencies closer than the **coherence bandwidth** experience roughly the same gain:`,
                )}
              </P>
              <Eq>{r`B_c\approx\frac{1}{T_d}`}</Eq>
              <MultipathFigure />
              <P>
                {t(
                  r`Una señal mucho más estrecha que $B_c$ experimenta una única ganancia constante (**desvanecimiento plano**). Una señal más ancha abarca picos y valles (**desvanecimiento selectivo en frecuencia**).`,
                  r`A signal much narrower than $B_c$ experiences a single constant gain (**flat** fading). A wider signal spans peaks and notches (**frequency-selective** fading).`,
                )}
              </P>
            </>
          ),
        },
        {
          id: 'motion',
          title: t(
            'Movimiento y tiempo de coherencia',
            'Motion and coherence time',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Cuando un receptor se mueve a velocidad $v$, la longitud de cada trayecto cambia y su fase gira. El desplazamiento Doppler máximo es $f_D=v f_c/c$, de modo que el canal permanece casi constante durante un **tiempo de coherencia**`,
                  r`When a receiver moves at speed $v$, each path length changes and its phase rotates. The maximum Doppler shift is $f_D=v f_c/c$, so the channel stays roughly constant for a **coherence time**`,
                )}
              </P>
              <Eq>{r`T_c\approx\frac{1}{f_D}=\frac{c}{v\,f_c}`}</Eq>
              <TraceFigure />
              <P>
                {t(
                  r`Tanto $B_c$ como $T_c$ son escalas de orden de magnitud; distintos libros difieren en pequeñas constantes numéricas.`,
                  r`Both $B_c$ and $T_c$ are order-of-magnitude scales; textbooks differ by small constant factors.`,
                )}
              </P>
              <P>
                {t(
                  r`En enlaces inalámbricos típicos, $T_d$ es del orden de microsegundos mientras que $T_c$ es de milisegundos ($T_d\ll T_c$, un canal **subdisperso**). Esto deja margen suficiente para estimar el canal con símbolos piloto antes de que cambie, así que en adelante asumiremos que el receptor conoce el canal (CSIR). Que el transmisor también lo conozca (CSIT) es una cuestión aparte.`,
                  r`In typical wireless links, $T_d$ is on the order of microseconds while $T_c$ is milliseconds ($T_d\ll T_c$, an **underspread** channel). That leaves enough time to measure the channel with pilot symbols before it changes, so from here on we assume the receiver knows the channel (CSIR). Whether the transmitter also knows it (CSIT) is a separate question.`,
                )}
              </P>
            </>
          ),
        },
        {
          id: 'regimes',
          title: t(
            'Cuatro regímenes de desvanecimiento',
            'Four fading regimes',
          ),
          body: (
            <>
              <P>
                {t(
                  r`En el modelo de **desvanecimiento por bloques**, el canal es constante dentro de cada celda tiempo-frecuencia de tamaño $T_c \times B_c$ e independiente entre celdas. El comportamiento depende de cuántas celdas abarque una misma palabra código.`,
                  r`In the **block fading** model, the channel is constant inside each time-frequency tile of size $T_c \times B_c$ and independent across tiles. Behavior depends on how many tiles a single codeword spans.`,
                )}
              </P>
              <RegimeFigure />
              <Table
                head={[
                  '',
                  t(r`Ancho de banda $< B_c$`, r`Bandwidth $< B_c$`),
                  t(r`Ancho de banda $> B_c$`, r`Bandwidth $> B_c$`),
                ]}
                rows={[
                  [
                    t(r`Duración $< T_c$`, r`Duration $< T_c$`),
                    t(
                      '**Lento y plano.** Un único desvanecimiento afecta a toda la palabra código.',
                      '**Slow, flat.** One fade governs the whole codeword.',
                    ),
                    t(
                      '**Lento y selectivo.** Diversidad en frecuencia entre subbandas.',
                      '**Slow, selective.** Frequency diversity across subbands.',
                    ),
                  ],
                  [
                    t(r`Duración $> T_c$`, r`Duration $> T_c$`),
                    t(
                      '**Rápido y plano.** Diversidad en el tiempo entre desvanecimientos.',
                      '**Fast, flat.** Time diversity across fades.',
                    ),
                    t(
                      '**Rápido y selectivo.** Diversidad en tiempo y frecuencia.',
                      '**Fast, selective.** Diversity in both time and frequency.',
                    ),
                  ],
                ]}
              />
              <Slip>
                {t(
                  r`La relación entre la duración de la palabra código y $T_c$ decide si el desvanecimiento es lento o rápido. Un mismo móvil en movimiento ve desvanecimiento lento para un paquete de control de 1 ms y desvanecimiento rápido para un bloque de vídeo de 1 s.`,
                  r`The ratio of codeword duration to $T_c$ determines whether fading is slow or fast. The same moving phone sees slow fading for a 1 ms control packet and fast fading for a 1 s video block.`,
                )}
              </Slip>
            </>
          ),
        },
        {
          id: 'rayleigh',
          title: t(
            'Rayleigh y desvanecimientos profundos',
            'Rayleigh fading and deep fades',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Cuando llegan muchos trayectos dispersos sin una línea de vista dominante, el teorema central del límite hace que la ganancia compleja $h$ sea gaussiana circularmente simétrica. Normalizando $\E[|h|^2]=1$, la energía del canal $\beta=|h|^2$ sigue una distribución exponencial con densidad $f(\beta)=e^{-\beta}$ para $\beta\ge 0$.`,
                  r`When many scattered paths arrive with no dominant line of sight, the central limit theorem makes the complex gain $h$ circularly symmetric Gaussian. Normalizing $\E[|h|^2]=1$, the channel energy $\beta=|h|^2$ is exponentially distributed with density $f(\beta)=e^{-\beta}$ for $\beta\ge 0$.`,
                )}
              </P>
              <P>
                {t(
                  r`Con SNR media $\gamma$, la SNR instantánea es $\gamma\beta$. Se produce un **desvanecimiento profundo** cuando $\gamma\beta < 1$:`,
                  r`With mean SNR $\gamma$, the instantaneous SNR is $\gamma\beta$. A **deep fade** occurs when $\gamma\beta < 1$:`,
                )}
              </P>
              <Result
                name={t(
                  'Probabilidad de desvanecimiento profundo',
                  'Deep-fade probability',
                )}
                tex={r`\Pr(\gamma\beta<1)=1-e^{-1/\gamma}\approx\frac1\gamma`}
                when={t(
                  'Desvanecimiento Rayleigh con SNR media alta. Multiplicar la potencia por diez solo divide por diez los desvanecimientos profundos.',
                  'Rayleigh fading at high mean SNR. Increasing power tenfold cuts deep fades only tenfold.',
                )}
              />
              <P>
                {t(
                  r`A SNR alta, solo importa el comportamiento de $f(\beta)$ cerca de cero. Si $f(\beta)\approx c\,\beta^Q$ cerca de $\beta=0$, la probabilidad de desvanecimiento profundo escala como $\gamma^{-(Q+1)}$. El desvanecimiento Rayleigh con una sola antena tiene $Q=0$; la siguiente lección muestra cómo varias antenas elevan $Q$.`,
                  r`At high SNR, only the behavior of $f(\beta)$ near zero matters. If $f(\beta)\approx c\,\beta^Q$ near $\beta=0$, the deep-fade probability scales as $\gamma^{-(Q+1)}$. Single-antenna Rayleigh fading has $Q=0$; the next lesson shows how multiple antennas raise $Q$.`,
                )}
              </P>
            </>
          ),
        },
        {
          id: 'outage',
          title: t(
            'Probabilidad y capacidad de corte',
            'Outage probability and outage capacity',
          ),
          body: (
            <>
              <P>
                {t(
                  r`En desvanecimiento lento, el transmisor elige una tasa $R$ sin conocer $\beta$. La información mutua instantánea es $\log_2(1+\gamma\beta)$; siempre que $\log_2(1+\gamma\beta)<R$, la transmisión fiable a tasa $R$ resulta imposible en ese estado del canal y el enlace sufre un **corte** (*outage*).`,
                  r`In slow fading, the transmitter picks a rate $R$ without knowing $\beta$. The instantaneous mutual information is $\log_2(1+\gamma\beta)$; whenever $\log_2(1+\gamma\beta)<R$, reliable transmission at rate $R$ is impossible in that channel state and the link is in **outage**.`,
                )}
              </P>
              <Result
                name={t('Probabilidad de corte', 'Outage probability')}
                tex={r`\begin{aligned}P_{\text{out}}(R)&=\Pr\big(\log_2(1+\gamma\beta)<R\big)\\&=1-\exp\!\left(-\frac{2^R-1}{\gamma}\right)\approx\frac{2^R-1}{\gamma}\end{aligned}`}
                when={t(
                  'La primera línea vale para cualquier distribución de desvanecimiento; la exponencial corresponde a Rayleigh con una antena.',
                  'The first line holds for any fading distribution; the exponential is for single-antenna Rayleigh fading.',
                )}
              />
              <P>
                {t(
                  r`Como $\beta$ puede acercarse arbitrariamente a cero, la capacidad estricta con probabilidad de corte nula en desvanecimiento Rayleigh lento es **0**. En su lugar, fijamos una probabilidad de corte tolerable $\varepsilon$ y buscamos la tasa máxima $C_\varepsilon$ tal que $P_{\text{out}}(C_\varepsilon)=\varepsilon$:`,
                  r`Because $\beta$ can be arbitrarily close to zero, the strict zero-outage capacity of slow Rayleigh fading is **0**. Instead, we fix a tolerable outage $\varepsilon$ and find the maximum rate $C_\varepsilon$ such that $P_{\text{out}}(C_\varepsilon)=\varepsilon$:`,
                )}
              </P>
              <Result
                name={t('Capacidad de corte', 'Outage capacity')}
                tex={r`C_\varepsilon=\log_2\!\big(1+\gamma\,F_\beta^{-1}(\varepsilon)\big)`}
                when={t(
                  r`$F_\beta(x)=\Pr(\beta<x)$. Para desvanecimiento Rayleigh, $F_\beta^{-1}(\varepsilon)=\ln\frac{1}{1-\varepsilon}\approx\varepsilon$.`,
                  r`$F_\beta(x)=\Pr(\beta<x)$. For Rayleigh fading, $F_\beta^{-1}(\varepsilon)=\ln\frac{1}{1-\varepsilon}\approx\varepsilon$.`,
                )}
              />
              <P>
                {t(
                  r`Para $\varepsilon=1\%$, la SNR efectiva queda multiplicada por aproximadamente 0.01, una penalización de 20 dB. A SNR alta esto resta $\log_2 100\approx 6.6$ b/s/Hz; a SNR baja, donde la tasa es proporcional a la SNR, deja solo un 1% de la capacidad AWGN.`,
                  r`For $\varepsilon=1\%$, the effective SNR is scaled by roughly 0.01, a 20 dB penalty. At high SNR that subtracts $\log_2 100\approx 6.6$ b/s/Hz; at low SNR, where rate is proportional to SNR, it leaves only 1% of the AWGN capacity.`,
                )}
              </P>
              <OutageCapacityFigure />
              <P>
                {t(
                  r`Si el receptor puede pedir retransmisiones, el caudal medio es $\bar R=(1-P_{\text{out}}(R))\,R$. Maximizar $\bar R$ suele aceptar una probabilidad de corte muy superior al 1%.`,
                  r`If the receiver can request retransmissions, average throughput is $\bar R=(1-P_{\text{out}}(R))\,R$. Maximizing $\bar R$ typically accepts a much higher outage probability than 1%.`,
                )}
              </P>
              <Ask
                question={t(
                  r`Un enlace Rayleigh de una sola antena opera a $\gamma=20$ dB y $R=1$ b/s/Hz. ¿Cuánta potencia extra hace falta para reducir la probabilidad de corte del 1% al 0.01%?`,
                  r`A single-antenna Rayleigh link runs at $\gamma=20$ dB and $R=1$ b/s/Hz. How much extra power cuts outage from 1% to 0.01%?`,
                )}
                options={[
                  {
                    text: t('20 dB más', '20 dB more'),
                    right: true,
                    reply: t(
                      r`Como $P_{\text{out}}\approx(2^R-1)/\gamma$, dividir el corte por 100 exige multiplicar la potencia por 100 (20 dB).`,
                      r`Since $P_{\text{out}}\approx(2^R-1)/\gamma$, reducing outage by 100× requires 100× more power (20 dB).`,
                    ),
                  },
                  {
                    text: t('3 dB más', '3 dB more'),
                    reply: t(
                      r`Duplicar la potencia solo reduce el corte a la mitad, del 1% al 0.5%.`,
                      r`Doubling the power only halves the outage, from 1% to 0.5%.`,
                    ),
                  },
                  {
                    text: t('10 dB más', '10 dB more'),
                    reply: t(
                      r`Multiplicar la potencia por diez reduce el corte al 0.1%, solo a mitad de camino en escala logarítmica.`,
                      r`Ten times the power reduces outage to 0.1%, only halfway on a log scale.`,
                    ),
                  },
                ]}
              />
              <Derivation
                title={t(
                  'Deducción de la capacidad de corte',
                  'Deriving outage capacity',
                )}
                steps={[
                  {
                    say: t(
                      r`Igualamos la probabilidad de corte a $\varepsilon$.`,
                      r`Set the outage probability equal to $\varepsilon$.`,
                    ),
                    tex: r`F_\beta\!\left(\frac{2^{R}-1}{\gamma}\right)=\varepsilon`,
                  },
                  {
                    say: t(
                      r`Invertimos la función de distribución $F_\beta$ y despejamos $R$.`,
                      r`Invert the CDF $F_\beta$ and solve for $R$.`,
                    ),
                    tex: r`2^R-1=\gamma F_\beta^{-1}(\varepsilon)\;\Rightarrow\; R=\log_2\!\big(1+\gamma F_\beta^{-1}(\varepsilon)\big)`,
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
