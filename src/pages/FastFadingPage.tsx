import {
  Ask,
  Derivation,
  Result,
  Slip,
  Sub,
  Table,
} from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, P } from '@/components/Tex.tsx'
import {
  AveragingFigure,
  ErgodicFigure,
  InterleaverFigure,
  OfdmFigure,
  TimeWaterFigure,
  TwoStateFigure,
} from '@/figures/fast-fading.tsx'
import { useLocale } from '@/lib/locale-context.ts'

const r = String.raw

export function FastFadingPage() {
  const { t } = useLocale()
  return (
    <Lesson
      lead={t(
        'Cuando una palabra código abarca muchos intervalos de coherencia, los desvanecimientos profundos se compensan con los intervalos buenos. Las tasas por debajo de la capacidad ergódica pasan a ser fiables y, con CSIT, el transmisor puede concentrar más potencia en los estados fuertes.',
        'When a codeword spans many coherence intervals, deep fades average out with good intervals. Rates below the ergodic capacity become reliable, and with CSIT the transmitter can allocate more power to stronger fades.',
      )}
      sections={[
        {
          id: 'interleaving',
          title: t(
            'Entrelazado entre desvanecimientos',
            'Interleaving across fades',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Un desvanecimiento profundo destruye símbolos consecutivos. Si todos pertenecen a la misma palabra código, la decodificación falla. El **entrelazado** permuta símbolos entre varias palabras código antes de transmitir para que cada caída afecte solo a unos pocos símbolos por palabra, que el código corrector puede recuperar.`,
                  r`A deep fade wipes out consecutive symbols. If all of them belong to one codeword, decoding fails. **Interleaving** permutes symbols across multiple codewords before transmission so each fade hits only a few symbols per codeword, which the error-correcting code can repair.`,
                )}
              </P>
              <InterleaverFigure />
              <P>
                {t(
                  r`El precio es la latencia: el receptor debe esperar varios tiempos de coherencia para recomponer cada palabra código. Un entrelazado ideal da a cada símbolo un desvanecimiento independiente, modelo que usaremos en toda esta lección.`,
                  r`The trade-off is latency: the receiver must wait across several coherence times to reassemble each codeword. Ideal interleaving gives every symbol an independent fade, which is the model used throughout this lesson.`,
                )}
              </P>
              <Derivation
                title={t(
                  'Diseño de códigos sobre desvanecimientos independientes',
                  'Code design over independent fades',
                )}
                steps={[
                  {
                    say: t(
                      r`Repetir un símbolo a lo largo de $L$ desvanecimientos logra orden de diversidad $L$, pero divide la eficiencia espectral por $L$.`,
                      r`Repeating one symbol across $L$ fades achieves diversity order $L$, but reduces spectral efficiency by a factor of $L$.`,
                    ),
                  },
                  {
                    say: t(
                      r`Los códigos mejores reparten distintas combinaciones lineales entre los $L$ desvanecimientos para que dos palabras código distintas $\mathbf x_A$ y $\mathbf x_B$ difieran en todas las posiciones. A SNR alta, la probabilidad de error por pares depende del producto de las diferencias al cuadrado en cada coordenada:`,
                      r`Better codes spread different linear combinations across all $L$ fades so any two distinct codewords $\mathbf x_A$ and $\mathbf x_B$ differ in every position. At high SNR, pairwise error probability depends on the product of squared coordinate differences:`,
                    ),
                    tex: r`\Pr(\mathbf x_A\to\mathbf x_B)\lesssim\frac{4^L}{\gamma^{L}\,\prod_{\ell=1}^{L}|d_\ell|^2},\qquad d_\ell=x_{A,\ell}-x_{B,\ell}`,
                  },
                  {
                    say: t(
                      r`Rotar un par de símbolos QPSK un ángulo adecuado alcanza diversidad $L=2$ sin pérdida de tasa. En canales con desvanecimiento, la **distancia producto** importa más que la distancia euclídea.`,
                      r`Rotating a pair of QPSK symbols by a suitable angle achieves diversity $L=2$ with no rate loss. Over fading channels, **product distance** matters more than Euclidean distance.`,
                    ),
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'ergodic',
          title: t('Capacidad ergódica', 'Ergodic capacity'),
          body: (
            <>
              <P>
                {t(
                  r`Una palabra código que abarca $L$ desvanecimientos independientes observa una información mutua media de $\frac1L\sum_{\ell=1}^L\log_2(1+\gamma\beta_\ell)$. Por la ley de los grandes números, esta media se concentra en torno a su esperanza al crecer $L$: la probabilidad de corte tiende a cero por debajo de la media y a 1 por encima.`,
                  r`A codeword spanning $L$ independent fades sees an average mutual information of $\frac1L\sum_{\ell=1}^L\log_2(1+\gamma\beta_\ell)$. By the law of large numbers, this concentrates tightly around its mean as $L$ grows: outage vanishes for any rate below the mean and approaches 1 above it.`,
                )}
              </P>
              <AveragingFigure />
              <Result
                name={t(
                  'Capacidad ergódica (solo CSIR)',
                  'Ergodic capacity (CSIR only)',
                )}
                tex={r`C_{\text{erg}}=\E\big[\log_2(1+\gamma\beta)\big]\;\le\;\log_2\!\big(1+\gamma\,\E[\beta]\big)`}
                when={t(
                  r`Potencia transmitida constante y tasa fija. Por la desigualdad de Jensen sobre el logaritmo cóncavo, el desvanecimiento reduce la capacidad ergódica frente a un canal AWGN con la misma SNR media.`,
                  r`Constant transmit power and fixed rate. By Jensen's inequality on the concave logarithm, fading lowers ergodic capacity relative to AWGN with the same mean SNR.`,
                )}
              />
              <P>
                {t(
                  r`A SNR baja, $\log_2(1+\gamma\beta)\approx\gamma\beta/\ln 2$ es casi lineal, así que el desvanecimiento apenas produce pérdida. A SNR alta, la brecha se aproxima a $\E[\log_2\beta]=-0.83$ b/s/Hz en Rayleigh, equivalente a 2.5 dB de potencia.`,
                  r`At low SNR, $\log_2(1+\gamma\beta)\approx\gamma\beta/\ln 2$ is nearly linear, so fading causes almost no loss. At high SNR, the gap approaches $\E[\log_2\beta]=-0.83$ b/s/Hz for Rayleigh fading, equivalent to 2.5 dB of power.`,
                )}
              </P>
              <ErgodicFigure />
              <P>
                {t(
                  r`Varias antenas receptoras cierran esta brecha con rapidez porque la energía combinada fluctúa menos. Para $K\ge 2$ ramas Rayleigh i.i.d.:`,
                  r`Multiple receive antennas shrink this gap rapidly because the combined energy fluctuates less. For $K\ge 2$ i.i.d. Rayleigh branches:`,
                )}
              </P>
              <Eq>{r`\log_2\!\big(1+(K-1)\gamma\big)\;\le\;C_{\text{erg}}\;\le\;\log_2(1+K\gamma)`}</Eq>
              <Derivation
                title={t(
                  'Demostración de las cotas superior e inferior',
                  'Proof of the upper and lower bounds',
                )}
                steps={[
                  {
                    say: t(
                      r`Cota superior: $\log_2(1+\gamma\beta)$ es cóncava en $\beta$, así que Jensen da $\E[\log_2(1+\gamma\beta)]\le\log_2(1+\gamma\E[\beta])=\log_2(1+K\gamma)$.`,
                      r`Upper bound: $\log_2(1+\gamma\beta)$ is concave in $\beta$, so Jensen gives $\E[\log_2(1+\gamma\beta)]\le\log_2(1+\gamma\E[\beta])=\log_2(1+K\gamma)$.`,
                    ),
                  },
                  {
                    say: t(
                      r`Cota inferior: definimos $u=1/\beta$. Como $\log_2(1+\gamma/u)$ es convexa en $u$, Jensen se invierte y $\E[1/\beta]=\frac{1}{K-1}$.`,
                      r`Lower bound: write $u=1/\beta$. Since $\log_2(1+\gamma/u)$ is convex in $u$, Jensen reverses and $\E[1/\beta]=\frac{1}{K-1}$.`,
                    ),
                    tex: r`\E\big[\log_2(1+\tfrac{\gamma}{u})\big]\ge\log_2\!\left(1+\frac{\gamma}{\E[u]}\right),\qquad \E[1/\beta]=\frac1{K-1}`,
                  },
                ]}
              />
              <Ask
                question={t(
                  'Una llamada de voz debe decodificarse cada 5 ms con un tiempo de coherencia de 50 ms. ¿Es la capacidad ergódica la métrica adecuada?',
                  'A voice call must decode every 5 ms while the coherence time is 50 ms. Is ergodic capacity the right performance metric?',
                )}
                options={[
                  {
                    text: t(
                      'No. Cada palabra código ve un solo desvanecimiento, así que manda la capacidad de corte.',
                      'No. Each codeword sees one fade, so outage capacity governs the link.',
                    ),
                    right: true,
                    reply: t(
                      r`La capacidad ergódica exige palabras código que abarquen muchos tiempos de coherencia. La voz con latencia estricta depende de la capacidad de corte, la diversidad o el control de potencia.`,
                      r`Ergodic capacity requires codewords spanning many coherence times. Latency-constrained voice relies on outage capacity, diversity, or power control.`,
                    ),
                  },
                  {
                    text: t(
                      'Sí, porque los desvanecimientos se promedian a lo largo de la llamada.',
                      'Yes, because fades average out over the full call.',
                    ),
                    reply: t(
                      r`La llamada completa promedia en el tiempo, pero las palabras código individuales de 5 ms no. Un paquete enviado en un desvanecimiento profundo se pierde antes de que el canal se recupere.`,
                      r`The call averages over time, but individual 5 ms codewords do not. A packet sent during a deep fade is lost before the channel recovers.`,
                    ),
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'csit',
          title: t(
            'Conocimiento del canal en transmisión (CSIT)',
            'Transmit channel knowledge (CSIT)',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Los estados independientes de desvanecimiento en el tiempo actúan como canales paralelos. Cuando el transmisor conoce $\beta$, la capacidad se maximiza mediante llenado de agua en el tiempo:`,
                  r`Independent fading states over time act like parallel channels. When the transmitter knows $\beta$, capacity is maximized by water-filling over time:`,
                )}
              </P>
              <Result
                name={t(
                  'Llenado de agua sobre estados de desvanecimiento',
                  'Water-filling over fading states',
                )}
                tex={r`P(\beta)=\left(\nu-\frac{N_0}{\beta}\right)^{\!+},\qquad \E\big[P(\beta)\big]=P`}
                when={t(
                  r`Asigna más potencia en los estados fuertes del canal y permanece en silencio cuando $\beta\le N_0/\nu$.`,
                  r`Allocate more power during strong channel states and stay silent when $\beta\le N_0/\nu$.`,
                )}
              />
              <TwoStateFigure />
              <P>
                {t(
                  r`La inversión de canal y el llenado de agua mueven la potencia en sentidos opuestos: la inversión refuerza los estados débiles para mantener una tasa constante con retardo mínimo, mientras que el llenado de agua concentra la potencia en los estados fuertes para maximizar la tasa media.`,
                  r`Channel inversion and water-filling push power in opposite directions: inversion boosts weak states to hold a constant rate with minimal delay, while water-filling concentrates power on strong states to maximize average rate.`,
                )}
              </P>
              <Table
                head={[
                  t('Política', 'Policy'),
                  t('Tasa', 'Rate'),
                  t('Retardo', 'Delay'),
                  t('En TX', 'Transmitter needs'),
                ]}
                rows={[
                  [
                    t('Potencia y tasa fijas', 'Constant power, fixed rate'),
                    r`$C_{\text{erg}}$`,
                    t('varios estados', 'many fades'),
                    t('nada', 'none'),
                  ],
                  [
                    t(
                      'Potencia fija, tasa adapt.',
                      'Constant power, adaptive rate',
                    ),
                    r`$C_{\text{erg}}$`,
                    t('un estado por código', 'one fade per code'),
                    'CSIT',
                  ],
                  [
                    t('Llenado de agua', 'Water-filling'),
                    t('máxima', 'maximum'),
                    t('un estado por código', 'one fade per code'),
                    'CSIT',
                  ],
                  [
                    t('Inversión de canal', 'Channel inversion'),
                    r`$\log_2(1+\gamma/\E[1/\beta])$`,
                    t('mínimo (tasa fija)', 'lowest (fixed rate)'),
                    'CSIT',
                  ],
                ]}
              />
              <P>
                {t(
                  r`El CSIT ayuda sobre todo a SNR baja. A SNR alta, el llenado de agua y la potencia constante casi coinciden; a SNR baja, esperar a los picos del canal puede superar a un canal AWGN sin desvanecimiento con la misma potencia media.`,
                  r`CSIT helps most at low SNR. At high SNR, water-filling and constant power nearly coincide; at low SNR, waiting for channel peaks can beat a non-fading AWGN channel of the same average power.`,
                )}
              </P>
              <TimeWaterFigure />
              <Slip>
                {t(
                  r`Adaptar solo la tasa manteniendo la potencia constante consigue la misma capacidad ergódica que no tener CSIT. La codificación se vuelve más corta y sencilla, mientras que la capacidad extra procede específicamente de la adaptación de potencia.`,
                  r`Adapting only the rate while holding power constant achieves the same ergodic capacity as having no CSIT. Coding becomes shorter and simpler, while the extra capacity comes specifically from power allocation.`,
                )}
              </Slip>
            </>
          ),
        },
        {
          id: 'frequency',
          title: t(
            'Canales selectivos en frecuencia y OFDM',
            'Frequency-selective channels and OFDM',
          ),
          subsections: [
            {
              id: 'prefix-overhead',
              title: t(
                'Sobrecarga del prefijo cíclico',
                'Cyclic prefix overhead',
              ),
            },
          ],
          body: (
            <>
              <P>
                {t(
                  r`OFDM divide un canal ancho selectivo en frecuencia en $N$ subportadoras estrechas. Anteponer un **prefijo cíclico** más largo que la dispersión de retardo convierte la convolución lineal en convolución circular, que la transformada discreta de Fourier diagonaliza en $N$ subportadoras paralelas con desvanecimiento plano:`,
                  r`OFDM divides a wideband frequency-selective channel into $N$ narrow subcarriers. Prepending a **cyclic prefix** longer than the delay spread turns linear convolution into circular convolution, which the discrete Fourier transform diagonalizes into $N$ parallel flat-fading subcarriers:`,
                )}
              </P>
              <Eq>{r`Y_k=H_kX_k+W_k,\qquad H_k=\sum_\ell h_\ell\,e^{-j2\pi k\ell/N}`}</Eq>
              <P>
                {t(
                  r`Con CSIT, la asignación óptima de potencia es el llenado de agua entre subportadoras.`,
                  r`With CSIT, optimal power allocation is water-filling across subcarriers.`,
                )}
              </P>
              <OfdmFigure />
              <Sub id="prefix-overhead">
                {t('Sobrecarga del prefijo cíclico', 'Cyclic prefix overhead')}
              </Sub>
              <P>
                {t(
                  r`Un prefijo cíclico de duración $T_{cp}$ sobre una duración útil de símbolo $T_u$ consume una fracción $T_{cp}/(T_u+T_{cp})$ del tiempo de transmisión. Aumentar $T_u$ reduce esta sobrecarga, pero $T_u$ debe quedarse muy por debajo de $T_c$ para que el canal no derive dentro de un símbolo. La ventana de operación $T_d\ll T_u\ll T_c$ existe porque el canal es subdisperso.`,
                  r`A cyclic prefix of duration $T_{cp}$ on a useful symbol duration $T_u$ consumes a fraction $T_{cp}/(T_u+T_{cp})$ of transmission time. Increasing $T_u$ shrinks this overhead, but $T_u$ must stay well below $T_c$ so the channel does not drift within a symbol. The operating window $T_d\ll T_u\ll T_c$ exists because the channel is underspread.`,
                )}
              </P>
              <P>
                {t(
                  r`Sin CSIT, codificar a través de subportadoras que abarcan muchos anchos de banda de coherencia promedia en frecuencia igual que el entrelazado promedia en el tiempo.`,
                  r`Without CSIT, coding across subcarriers spanning many coherence bandwidths averages over frequency in the same way interleaving averages over time.`,
                )}
              </P>
            </>
          ),
        },
      ]}
    />
  )
}
