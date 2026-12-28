import { Ask, Derivation, Result, Slip, Table } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import {
  BandwidthFigure,
  ConstellationFigure,
  EbN0Figure,
  HardDecisionFigure,
} from '@/figures/gaussian.tsx'
import { useLocale } from '@/lib/locale-context.ts'

const r = String.raw

export function GaussianPage() {
  const { t } = useLocale()
  return (
    <Lesson
      lead={t(
        'Los receptores físicos añaden ruido térmico continuo a la señal. La fórmula de Shannon-Hartley da la capacidad exacta y muestra cómo se intercambian potencia y ancho de banda.',
        'Physical receivers add continuous thermal noise to the signal. The Shannon-Hartley formula gives the exact capacity and shows how power and bandwidth trade off.',
      )}
      sections={[
        {
          id: 'differential',
          title: t('Entropía diferencial', 'Differential entropy'),
          body: (
            <>
              <P>
                {t(
                  r`Cuantizar una variable continua $X$ en intervalos de anchura $\Delta$ da una entropía discreta aproximada de $h(X)+\log_2\frac1\Delta$. Cuando $\Delta\to 0$, $\log_2\frac1\Delta$ diverge, mientras que la parte dependiente de la densidad define la **entropía diferencial**:`,
                  r`Quantizing a continuous variable $X$ into bins of width $\Delta$ gives discrete entropy approximately $h(X)+\log_2\frac1\Delta$. As $\Delta\to 0$, $\log_2\frac1\Delta$ diverges, while the density-dependent part defines the **differential entropy**:`,
                )}
              </P>
              <Eq>{r`h(X)=\int f(x)\log_2\frac{1}{f(x)}\,dx`}</Eq>
              <P>
                {t(
                  r`En la información mutua $I(X;Y)=h(Y)-h(Y|X)$, los términos $\log_2\frac1\Delta$ se cancelan, así que la información mutua conserva su significado operativo exacto en bits.`,
                  r`In mutual information $I(X;Y)=h(Y)-h(Y|X)$, the $\log_2\frac1\Delta$ terms cancel, so mutual information retains its exact operational meaning in bits.`,
                )}
              </P>
              <List
                items={[
                  t(
                    r`Invariancia ante traslaciones: $h(X+c)=h(X)$.`,
                    r`Translation invariance: $h(X+c)=h(X)$.`,
                  ),
                  t(
                    r`Escalado: $h(aX)=h(X)+\log_2|a|$.`,
                    r`Scaling: $h(aX)=h(X)+\log_2|a|$.`,
                  ),
                  t(
                    r`Puede ser negativa: una variable uniforme en $[0,\frac12]$ tiene $h=-1$ bit.`,
                    r`Can be negative: a uniform variable on $[0,\frac12]$ has $h=-1$ bit.`,
                  ),
                ]}
              />
              <Table
                head={[
                  t('Restricción', 'Constraint'),
                  t('Densidad de máxima entropía', 'Max-entropy density'),
                  r`$h$`,
                ]}
                rows={[
                  [
                    t(r`varianza $\sigma^2$`, r`variance $\sigma^2$`),
                    t('gaussiana', 'Gaussian'),
                    r`$\frac12\log_2(2\pi e\sigma^2)$`,
                  ],
                  [
                    t(r`soporte de anchura $S$`, r`support of width $S$`),
                    t('uniforme', 'uniform'),
                    r`$\log_2 S$`,
                  ],
                  [
                    t(r`positiva, media $\mu$`, r`positive, mean $\mu$`),
                    t('exponencial', 'exponential'),
                    r`$\log_2(e\mu)$`,
                  ],
                ]}
              />
              <Derivation
                title={t(
                  'Por qué la gaussiana maximiza la entropía diferencial a varianza fija',
                  'Why the Gaussian maximizes differential entropy at fixed variance',
                )}
                steps={[
                  {
                    say: t(
                      r`La desigualdad de Gibbs también vale para densidades. Para cualquier densidad $f$ con varianza $\sigma^2$, sea $g$ la gaussiana con la misma media y varianza.`,
                      r`Gibbs's inequality holds for densities too. For any density $f$ with variance $\sigma^2$, let $g$ be the Gaussian with the same mean and variance.`,
                    ),
                    tex: r`h(f)\le\int f(x)\log_2\frac1{g(x)}\,dx`,
                  },
                  {
                    say: t(
                      r`Como $\log_2(1/g(x))$ es cuadrática en $x$, la integral depende de $f$ únicamente a través de su varianza $\sigma^2$.`,
                      r`Because $\log_2(1/g(x))$ is quadratic in $x$, the integral depends on $f$ only through its variance $\sigma^2$.`,
                    ),
                    tex: r`\begin{aligned}\int f\log_2\frac1g&=\tfrac12\log_2(2\pi\sigma^2)+\frac{\sigma^2}{2\sigma^2}\log_2 e\\&=\tfrac12\log_2(2\pi e\sigma^2)\end{aligned}`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'awgn',
          title: t('Capacidad del canal AWGN', 'Capacity of the AWGN channel'),
          body: (
            <>
              <P>
                {t(
                  r`Considera $Y=X+W$, donde $X$ tiene potencia media $\E[X^2]\le P$ y el ruido independiente es $W\sim\mathcal N(0,\sigma^2)$. Como $h(Y|X)=h(W)$ es fijo, maximizar $I(X;Y)=h(Y)-h(W)$ equivale a maximizar $h(Y)$ sujeto a $\mathrm{Var}(Y)\le P+\sigma^2$. Una entrada gaussiana $X\sim\mathcal N(0,P)$ hace que $Y$ sea gaussiana y alcanza el máximo.`,
                  r`Consider $Y=X+W$, where $X$ has average power $\E[X^2]\le P$ and independent noise $W\sim\mathcal N(0,\sigma^2)$. Since $h(Y|X)=h(W)$ is fixed, maximizing $I(X;Y)=h(Y)-h(W)$ means maximizing $h(Y)$ subject to $\mathrm{Var}(Y)\le P+\sigma^2$. A Gaussian input $X\sim\mathcal N(0,P)$ makes $Y$ Gaussian and achieves the maximum.`,
                )}
              </P>
              <Result
                name={t('Capacidad AWGN', 'AWGN capacity')}
                tex={t(
                  r`C=\tfrac12\log_2\!\left(1+\frac{P}{\sigma^2}\right)\ \text{bits/uso real},\qquad C=\log_2(1+\SNR)\ \text{bits/uso complejo}`,
                  r`C=\tfrac12\log_2\!\left(1+\frac{P}{\sigma^2}\right)\ \text{bits/real use},\qquad C=\log_2(1+\SNR)\ \text{bits/complex use}`,
                )}
                when={t(
                  'Un símbolo complejo consta de dos dimensiones reales (I y Q), cada una con la mitad de la potencia y la mitad del ruido, lo que mantiene la misma SNR en ambas.',
                  'A complex symbol consists of two real dimensions (I and Q), each with half the power and half the noise, giving the same SNR on both.',
                )}
              />
              <P>
                {t(
                  r`El endurecimiento de esferas da la misma fórmula como heurística asintótica. En $N$ usos reales, el ruido se concentra en una capa delgada de radio $\sqrt{N(\sigma^2+\epsilon)}$ alrededor de cada palabra código, mientras que los vectores recibidos típicos se concentran cerca del radio $\sqrt{N(P+\sigma^2+\epsilon)}$. Como el volumen en $N$ dimensiones escala como $\text{radio}^N$, el cociente de volúmenes da el número asintótico de palabras código distinguibles con fiabilidad:`,
                  r`Sphere hardening gives the same formula as an asymptotic heuristic. Over $N$ real uses, noise concentrates on a thin shell of radius $\sqrt{N(\sigma^2+\epsilon)}$ around each codeword, while typical received vectors concentrate near radius $\sqrt{N(P+\sigma^2+\epsilon)}$. Because $N$-dimensional volume scales as $\text{radius}^N$, the ratio of volumes gives the asymptotic count of reliably distinguishable codewords:`,
                )}
              </P>
              <Eq>{r`M\approx\left(\frac{P+\sigma^2}{\sigma^2}\right)^{N/2}\;\Rightarrow\;\frac{\log_2M}{N}=\tfrac12\log_2(1+\SNR)`}</Eq>
              <Slip>
                {t(
                  r`Comprueba si el problema usa símbolos reales o complejos antes de escribir la fórmula. El factor $\frac12$ solo se aplica a símbolos reales. A partir de la lección 7, todos los canales son complejos.`,
                  r`Check whether the problem uses real or complex symbols before writing the formula. The factor $\frac12$ applies only to real symbols. From lesson 7 onward, all channels are complex.`,
                )}
              </Slip>
            </>
          ),
        },
        {
          id: 'bandwidth',
          title: t('Potencia y ancho de banda', 'Power and bandwidth'),
          body: (
            <>
              <P>
                {t(
                  r`Un canal paso banda de ancho de banda $B$ Hz admite $B$ símbolos complejos por segundo con potencia de ruido $N_0 B$:`,
                  r`A passband channel of bandwidth $B$ Hz supports $B$ complex symbols per second with noise power $N_0 B$:`,
                )}
              </P>
              <Eq>{r`C=B\log_2\!\left(1+\frac{P}{N_0B}\right)\ \text{bit/s}`}</Eq>
              <P>
                {t(
                  r`Aumentar $B$ añade grados de libertad, pero también deja entrar más ruido y reduce la SNR por símbolo. Con $B$ pequeño dominan los símbolos adicionales; cuando $B\to\infty$, la capacidad se estabiliza en el límite de banda ancha $\frac{P}{N_0\ln 2}$.`,
                  r`Increasing $B$ adds degrees of freedom, while also letting in more noise and lowering SNR per symbol. At small $B$ the extra symbols dominate; as $B\to\infty$, capacity levels off at the wideband limit $\frac{P}{N_0\ln 2}$.`,
                )}
              </P>
              <BandwidthFigure />
              <Table
                head={[
                  t('Régimen', 'Regime'),
                  t(r`Aproximación de $C$`, r`$C$ approximation`),
                  t('2× potencia', '2× power'),
                  t('2× ancho de banda', '2× bandwidth'),
                ]}
                rows={[
                  [
                    t(
                      r`Limitado en ancho de banda (SNR alta)`,
                      r`Bandwidth-limited (high SNR)`,
                    ),
                    r`$B\log_2\frac{P}{N_0B}$`,
                    t(r`suma $B$ bit/s`, r`adds $B$ bit/s`),
                    t('casi duplica $C$', 'nearly doubles $C$'),
                  ],
                  [
                    t(
                      r`Limitado en potencia (SNR baja)`,
                      r`Power-limited (low SNR)`,
                    ),
                    r`$\frac{P}{N_0\ln2}$`,
                    t('casi duplica $C$', 'nearly doubles $C$'),
                    t('ganancia mínima', 'minimal gain'),
                  ],
                ]}
              />
              <Ask
                question={t(
                  'Un enlace de sensores opera a -15 dB de SNR. ¿Duplicar el ancho de banda o duplicar la potencia transmitida duplica aproximadamente la capacidad?',
                  'A sensor link operates at −15 dB SNR. Would doubling the bandwidth or doubling the transmit power roughly double the capacity?',
                )}
                options={[
                  {
                    text: t('Duplicar la potencia', 'Doubling the power'),
                    right: true,
                    reply: t(
                      r`A SNR baja, $C\approx P/(N_0\ln2)$ es lineal en $P$ y casi independiente de $B$.`,
                      r`At low SNR, $C\approx P/(N_0\ln2)$ is linear in $P$ and nearly independent of $B$.`,
                    ),
                  },
                  {
                    text: t(
                      'Duplicar el ancho de banda',
                      'Doubling the bandwidth',
                    ),
                    reply: t(
                      r`A -15 dB el enlace está limitado en potencia. Duplicar $B$ duplica la tasa de símbolos y reduce a la mitad la SNR por símbolo, efectos que casi se cancelan.`,
                      r`At −15 dB the link is power-limited. Doubling $B$ doubles the symbol rate while halving the SNR per symbol, which nearly cancels.`,
                    ),
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'energy',
          title: t('Energía mínima por bit', 'Minimum energy per bit'),
          body: (
            <>
              <P>
                {t(
                  r`Con energía por bit de información $E_b$, la potencia total a tasa $R$ es $P=E_b R$. Al escribir la eficiencia espectral como $\eta=R/B$ (b/s/Hz), la condición $R\le C$ queda:`,
                  r`With energy per information bit $E_b$, total power at rate $R$ is $P=E_b R$. Writing spectral efficiency as $\eta=R/B$ (b/s/Hz), the condition $R\le C$ becomes:`,
                )}
              </P>
              <Result
                name={t('Energía mínima por bit', 'Minimum energy per bit')}
                tex={r`\EbN\;\ge\;\frac{2^{\eta}-1}{\eta}\;\xrightarrow{\ \eta\to0\ }\;\ln2 = -1.59\ \text{dB}`}
                when={t(
                  r`En $\eta=1$ b/s/Hz el límite es 0 dB. Por debajo de -1.59 dB no es posible ninguna transmisión fiable a tasa alguna.`,
                  r`At $\eta=1$ b/s/Hz the limit is 0 dB. No reliable transmission at any rate is possible below −1.59 dB.`,
                )}
              />
              <EbN0Figure />
            </>
          ),
        },
        {
          id: 'constellations',
          title: t(
            'Constelaciones y pérdida de conformado',
            'Discrete constellations and shaping loss',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Los transmisores reales envían puntos de una constelación finita como QPSK o $M$-QAM, lo que limita la tasa a $\log_2 M$ bits/símbolo. Incluso antes de saturarse, una rejilla QAM cuadrada uniforme queda por detrás de la capacidad AWGN porque su distribución es uniforme en vez de gaussiana. Para constelaciones QAM cuadradas uniformes cada vez mayores a alta eficiencia espectral (antes de la saturación), la brecha de potencia tiende a la **pérdida de conformado**:`,
                  r`Practical transmitters send points from a finite constellation such as QPSK or $M$-QAM, capping the rate at $\log_2 M$ bits/symbol. Even before saturation, a uniform square QAM grid falls behind AWGN capacity because its distribution is uniform rather than Gaussian. For increasingly large uniform square QAM constellations at high spectral efficiency (before saturation), the power gap approaches the **shaping loss**:`,
                )}
              </P>
              <Eq>{r`\frac{\pi e}{6}=1.53\ \text{dB}`}</Eq>
              <P>
                {t(
                  r`Códigos correctores de errores más potentes no pueden cerrar esa brecha; el conformado probabilístico (enviar los puntos exteriores con menor frecuencia) sí puede.`,
                  r`Stronger error-correcting codes cannot close this gap; probabilistic shaping (sending outer constellation points less often) can.`,
                )}
              </P>
              <ConstellationFigure />
              <P>
                {t(
                  r`A SNR baja, QPSK sigue de cerca la capacidad gaussiana hasta alrededor de 0 dB. Los enlaces adaptativos eligen la constelación más pequeña que aún no se ha saturado a la SNR de trabajo.`,
                  r`At low SNR, QPSK tracks Gaussian capacity closely up to about 0 dB. Adaptive links choose the smallest constellation that has not yet saturated at the operating SNR.`,
                )}
              </P>
            </>
          ),
        },
        {
          id: 'hard',
          title: t(
            'Decisiones duras frente a blandas',
            'Hard vs. soft decisions',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Enviar BPSK ($\pm\sqrt P$) por un canal AWGN real y quedarse solo con el signo de cada muestra recibida reduce el canal a un BSC con probabilidad de inversión $p=Q(\sqrt{\SNR})$ y capacidad $1-F(p)$. Por procesamiento de datos, descartar la amplitud siempre reduce la capacidad.`,
                  r`Sending BPSK ($\pm\sqrt P$) over a real AWGN channel and keeping only the sign of each received sample reduces the channel to a BSC with flip probability $p=Q(\sqrt{\SNR})$ and capacity $1-F(p)$. By data processing, discarding the amplitude always lowers capacity.`,
                )}
              </P>
              <HardDecisionFigure />
              <P>
                {t(
                  r`A SNR baja, las decisiones duras de signo conservan solo una fracción $2/\pi\approx 64\%$ de la capacidad con entrada blanda, una penalización cercana a 2 dB. Por eso los decodificadores modernos trabajan con razones de verosimilitud logarítmicas blandas en lugar de bits duros.`,
                  r`At low SNR, hard sign decisions retain only a fraction $2/\pi\approx 64\%$ of the soft-input capacity, a penalty of roughly 2 dB. Modern decoders therefore pass soft log-likelihood ratios instead of hard bits.`,
                )}
              </P>
            </>
          ),
        },
        {
          id: 'other-noise',
          title: t('Ruido aditivo no gaussiano', 'Non-Gaussian additive noise'),
          body: (
            <>
              <P>
                {t(
                  r`Como el ruido gaussiano tiene la máxima entropía diferencial para una varianza $\sigma^2$ dada, cualquier otro ruido aditivo de la misma varianza deja una capacidad estrictamente mayor:`,
                  r`Because Gaussian noise has the maximum differential entropy for a given variance $\sigma^2$, any other additive noise of the same variance leaves strictly higher capacity:`,
                )}
              </P>
              <Result
                name={t(
                  'Cotas para ruido no gaussiano',
                  'Bounds for non-Gaussian noise',
                )}
                tex={r`C_G\;\le\;C\;\le\;C_G+D\big(f_W\,\|\,\mathcal N(0,\sigma^2)\big)`}
                when={t(
                  r`$C_G=\frac12\log_2(1+P/\sigma^2)$ es la capacidad gaussiana para la misma varianza de ruido.`,
                  r`$C_G=\frac12\log_2(1+P/\sigma^2)$ is the Gaussian capacity for the same noise variance.`,
                )}
              />
              <P>
                {t(
                  r`Así, $C_G$ actúa como cota inferior en el peor caso siempre que solo se conozca la varianza del ruido (aunque alcanzarla con ruido no gaussiano puede exigir un decodificador distinto).`,
                  r`Thus $C_G$ is a worst-case lower bound on capacity whenever only the noise variance is known (though achieving it with non-Gaussian noise may require a different decoder).`,
                )}
              </P>
            </>
          ),
        },
      ]}
    />
  )
}
