import { Ask, Derivation, Result, Slip } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, P } from '@/components/Tex.tsx'
import {
  BlockErrorFigure,
  ClusterFigure,
  ExponentFigure,
  FanoFigure,
  RepetitionFigure,
} from '@/figures/channels.tsx'
import { useLocale } from '@/lib/locale-context.ts'

const r = String.raw

export function CodingTheoremPage() {
  const { t } = useLocale()
  return (
    <Lesson
      lead={t(
        'Repetir cada bit reduce los errores a costa de llevar la tasa de datos a cero. Shannon demostró que, a cualquier tasa por debajo de la capacidad $C$, códigos de bloque más largos hacen arbitrariamente pequeña la probabilidad de error sin sacrificar tasa.',
        'Repeating each bit lowers errors only by driving the data rate to zero. Shannon proved that at any rate below capacity $C$, longer block codes make the error probability arbitrarily small without sacrificing rate.',
      )}
      sections={[
        {
          id: 'repetition',
          title: t('Por qué falla la repetición', 'Why repetition fails'),
          body: (
            <>
              <P>
                {t(
                  r`Supongamos que un BSC invierte el 10% de los bits. Enviar cada bit 3 veces y decidir por mayoría falla solo si se invierten al menos 2 copias, rebajando el error a $3p^2(1-p)+p^3=0.028$. Cinco copias lo reducen a 0.0086, pero la tasa cae a $1/3$, luego a $1/5$, y tiende a cero conforme desaparece el error.`,
                  r`Suppose a BSC flips 10% of bits. Sending each bit 3 times and taking a majority vote fails only if at least 2 copies flip, cutting the error to $3p^2(1-p)+p^3=0.028$. Five copies cut it to 0.0086, but the rate falls to $1/3$, then $1/5$, and approaches zero as error vanishes.`,
                )}
              </P>
              <RepetitionFigure />
              <P>
                {t(
                  r`Cada punto de la región sombreada bajo $C$ es alcanzable con probabilidad de error arbitrariamente pequeña, muy a la derecha de la curva de repetición.`,
                  r`Every point in the shaded region below $C$ is achievable with vanishing error probability, far to the right of the repetition curve.`,
                )}
              </P>
            </>
          ),
        },
        {
          id: 'clusters',
          title: t(
            'Empaquetado de grupos de salida',
            'Packing output clusters',
          ),
          body: (
            <>
              <P>
                {t(
                  r`En vez de proteger un bit cada vez, codifica un bloque de $N$ símbolos. Al enviar una palabra código concreta $\mathbf x$, el ruido del canal dispersa el bloque recibido $\mathbf y$ sobre un grupo de unas $2^{NH(Y|X)}$ salidas típicas, dentro de un total de unas $2^{NH(Y)}$ secuencias recibidas típicas. Decodificar con fiabilidad exige que la probabilidad de confundir dos grupos tienda a cero, lo que acota asintóticamente el número de palabras código distinguibles por`,
                  r`Instead of protecting one bit at a time, encode a block of $N$ symbols. When a specific codeword $\mathbf x$ is sent, channel noise scatters the received block $\mathbf y$ over a cluster of roughly $2^{NH(Y|X)}$ typical outputs, out of roughly $2^{NH(Y)}$ typical received sequences overall. Reliable decoding requires the probability of confusing two clusters to vanish, which bounds the number of distinguishable codewords asymptotically by`,
                )}
              </P>
              <Eq>{r`\frac{2^{NH(Y)}}{2^{NH(Y|X)}}=2^{N\,I(X;Y)}`}</Eq>
              <P>
                {t(
                  r`Indexar $2^{NI(X;Y)}$ palabras código requiere $N\,I(X;Y)$ bits de mensaje en $N$ usos del canal, es decir, una tasa de $I(X;Y)$ bits/uso. Optimizar la distribución de entrada eleva esa tasa hasta $C$.`,
                  r`Indexing $2^{NI(X;Y)}$ codewords takes $N\,I(X;Y)$ message bits in $N$ channel uses, or rate $I(X;Y)$ bits/use. Optimizing the input distribution raises that rate to $C$.`,
                )}
              </P>
              <ClusterFigure />
              <Result
                name={t(
                  'Teorema de codificación de canal',
                  'Channel coding theorem',
                )}
                tex={t(
                  r`\begin{aligned}R<C&:\ \text{existen códigos con } P_e\to0\\ R>C&:\ P_e\text{ permanece alejada de }0\end{aligned}`,
                  r`\begin{aligned}R<C&:\ \text{codes exist with } P_e\to0\\ R>C&:\ P_e\text{ stays away from }0\end{aligned}`,
                )}
                when={t(
                  r`Al crecer la longitud de bloque $N\to\infty$ en un canal discreto sin memoria. Acercarse a error nulo muy cerca de $C$ exige bloques largos.`,
                  r`As block length $N\to\infty$ on a discrete memoryless channel. Reaching near-zero error close to $C$ requires long blocks.`,
                )}
              />
            </>
          ),
        },
        {
          id: 'cliff',
          title: t('El escalón a longitud finita', 'The finite-length cliff'),
          body: (
            <>
              <P>
                {t(
                  r`Con paquetes cortos, el error de paquete sube de forma gradual en torno a $C$. Aumentar la longitud de bloque afila la transición hasta formar un escalón en $R=C$.`,
                  r`For short packets, packet error rises gradually around $C$. Increasing the block length sharpens the transition into a step at $R=C$.`,
                )}
              </P>
              <BlockErrorFigure
                title={t(
                  'Error de paquete cerca de la capacidad',
                  'Packet error near capacity',
                )}
              />
              <Ask
                question={t(
                  r`Un enlace opera al 95% de la capacidad con demasiados errores de paquete, y no se pueden cambiar ni la tasa ni la potencia. ¿Qué lo soluciona?`,
                  r`A link operates at 95% of capacity with too many packet errors, and neither rate nor power can change. What fixes it?`,
                )}
                options={[
                  {
                    text: t(
                      'Usar palabras código más largas.',
                      'Use longer codewords.',
                    ),
                    right: true,
                    reply: t(
                      r`Por debajo de la capacidad, la probabilidad de error decae exponencialmente con la longitud de bloque $N$, cambiando retardo y complejidad de decodificación por fiabilidad.`,
                      r`Below capacity, error probability decays exponentially with block length $N$, trading delay and decoding complexity for reliability.`,
                    ),
                  },
                  {
                    text: t(
                      'Repetir cada paquete dos veces.',
                      'Repeat each packet twice.',
                    ),
                    reply: t(
                      r`Repetir paquetes reduce la tasa a la mitad e incumple el requisito de tasa.`,
                      r`Repeating packets halves the rate, violating the rate requirement.`,
                    ),
                  },
                  {
                    text: t(
                      'Nada; el canal tiene demasiado ruido.',
                      'Nothing; the channel is too noisy.',
                    ),
                    reply: t(
                      r`Eso solo ocurre por encima de la capacidad. Al 95% de $C$, la comunicación fiable sigue siendo posible.`,
                      r`That applies only above capacity. At 95% of $C$, reliable communication is still possible.`,
                    ),
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'achievable',
          title: t(
            'Códigos aleatorios y exponentes de error',
            'Random coding and error exponents',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Shannon no construyó un código concreto. Demostró que la probabilidad de error media sobre libros de códigos generados al azar tiende a cero para cualquier $R<C$, lo que garantiza la existencia de al menos un buen libro de códigos.`,
                  r`Shannon did not construct a specific code. He proved that the average error probability over randomly generated codebooks vanishes for any $R<C$, which guarantees that at least one good codebook exists.`,
                )}
              </P>
              <Derivation
                title={t(
                  'Esquema de la demostración por codificación aleatoria',
                  'Random coding proof sketch',
                )}
                steps={[
                  {
                    say: t(
                      r`Genera $2^{NR}$ palabras código de forma independiente según la distribución $p^*(x)$ que alcanza la capacidad. Dada $\mathbf y$, el decodificador busca la única palabra código que cumple $\frac1N\log_2\frac{p(\mathbf y|\mathbf x)}{p(\mathbf y)}\ge I(X;Y)-\delta$.`,
                      r`Generate $2^{NR}$ codewords independently from the capacity-achieving distribution $p^*(x)$. Given $\mathbf y$, the decoder looks for the unique codeword satisfying $\frac1N\log_2\frac{p(\mathbf y|\mathbf x)}{p(\mathbf y)}\ge I(X;Y)-\delta$.`,
                    ),
                  },
                  {
                    say: t(
                      r`Para la palabra código transmitida, este promedio muestral converge a $I(X;Y)$, así que la probabilidad $\epsilon_N$ de que falle la prueba tiende a 0 por la ley de los grandes números.`,
                      r`For the transmitted codeword, this sample average converges to $I(X;Y)$, so the probability $\epsilon_N$ that it fails the test goes to 0 by the law of large numbers.`,
                    ),
                  },
                  {
                    say: t(
                      r`Cualquier otra palabra código es independiente de $\mathbf y$, por lo que supera la prueba por coincidencia con probabilidad como mucho $2^{-N(I(X;Y)-\delta)}$.`,
                      r`Any other codeword is independent of $\mathbf y$, so it passes the test by coincidence with probability at most $2^{-N(I(X;Y)-\delta)}$.`,
                    ),
                  },
                  {
                    say: t(
                      'Sumar sobre las $2^{NR}-1$ palabras código erróneas acota el error total:',
                      'Summing over all $2^{NR}-1$ wrong codewords bounds total error:',
                    ),
                    tex: r`P_e\le\epsilon_N+2^{-N(I(X;Y)-R-\delta)}`,
                  },
                  {
                    say: t(
                      r`Siempre que $R<I(X;Y)$, elegir $\delta<I(X;Y)-R$ lleva ambos términos a 0 cuando $N\to\infty$.`,
                      r`Whenever $R<I(X;Y)$, choosing $\delta<I(X;Y)-R$ drives both terms to 0 as $N\to\infty$.`,
                    ),
                  },
                ]}
              />
              <P>
                {t(
                  r`Una cota más ajustada da $P_e\le 2^{-NE(R)}$. El **exponente de error** $E(R)$ es positivo para todo $R<C$ y tiende a 0 cuando $R\to C$, así que exprimir los últimos puntos porcentuales hacia la capacidad exige bloques mucho más largos.`,
                  r`A tighter bound gives $P_e\le 2^{-NE(R)}$. The **error exponent** $E(R)$ is positive for all $R<C$ and approaches 0 as $R\to C$, so pushing the last few percent toward capacity demands much longer blocks.`,
                )}
              </P>
              <ExponentFigure />
            </>
          ),
        },
        {
          id: 'converse',
          title: t(
            'Desigualdad de Fano y recíproco',
            "Fano's inequality and the converse",
          ),
          body: (
            <>
              <P>
                {t(
                  r`Si un decodificador estima $X$ con probabilidad de error $P_e$, la incertidumbre restante $H(X|Y)$ queda acotada revelando primero si la estimación falló (lo que cuesta $F(P_e)$ bits) y, en caso de fallo, cuál de los otros $N_x-1$ símbolos se envió:`,
                  r`If a decoder guesses $X$ with error probability $P_e$, the remaining uncertainty $H(X|Y)$ is bounded by revealing first whether the guess was wrong (costing $F(P_e)$ bits) and, if wrong, which of the other $N_x-1$ symbols was sent:`,
                )}
              </P>
              <Result
                name={t('Desigualdad de Fano', "Fano's inequality")}
                tex={r`H(X|Y)\le F(P_e)+P_e\log_2(N_x-1)`}
                when={t(
                  r`Una equivocación no nula obliga a tener error no nulo: si $H(X|Y)>0$, entonces $P_e>0$.`,
                  r`Nonzero equivocation forces nonzero error: if $H(X|Y)>0$, then $P_e>0$.`,
                )}
              />
              <Derivation
                title={t('Demostración del recíproco', 'Proof of the converse')}
                steps={[
                  {
                    say: t(
                      r`Codifica $L=NR$ bits de mensaje uniformes $\mathbf U$ en $N$ entradas del canal $\mathbf X$, que producen salidas $\mathbf Y$ y bits decodificados $\mathbf Z$.`,
                      r`Encode $L=NR$ uniform message bits $\mathbf U$ into $N$ channel inputs $\mathbf X$, producing outputs $\mathbf Y$ and decoded bits $\mathbf Z$.`,
                    ),
                  },
                  {
                    say: t(
                      'Por procesamiento de datos, codificar y decodificar no puede crear información mutua:',
                      'By data processing, encoding and decoding cannot create mutual information:',
                    ),
                    tex: r`I(\mathbf U;\mathbf Z)\le I(\mathbf X;\mathbf Y)`,
                  },
                  {
                    say: t(
                      'En $N$ usos de un canal sin memoria, la información mutua es como mucho $NC$:',
                      'Across $N$ uses of a memoryless channel, mutual information is at most $NC$:',
                    ),
                    tex: r`I(\mathbf X;\mathbf Y)\le NC`,
                  },
                  {
                    say: t(
                      'Por tanto, la incertidumbre sobrante es al menos el exceso de tasa:',
                      'Hence the leftover uncertainty is at least the excess rate:',
                    ),
                    tex: r`H(\mathbf U|\mathbf Z)=L-I(\mathbf U;\mathbf Z)\ge N(R-C)`,
                  },
                  {
                    say: t(
                      r`Para $R>C$, $H(\mathbf U|\mathbf Z)$ crece linealmente con $N$, así que la desigualdad de Fano mantiene $P_e$ estrictamente alejada de cero.`,
                      r`For $R>C$, $H(\mathbf U|\mathbf Z)$ grows linearly with $N$, so Fano's inequality bounds $P_e$ strictly away from zero.`,
                    ),
                  },
                ]}
              />
              <P>
                {t(
                  r`Aplicar la desigualdad de Fano bit a bit da un suelo infranqueable para la tasa de error de bit $P_b$ siempre que $R>C$: $R\,\big(1-F(P_b)\big)\le C$.`,
                  r`Applying Fano's inequality per bit yields a hard floor on the bit error rate $P_b$ whenever $R>C$: $R\,\big(1-F(P_b)\big)\le C$.`,
                )}
              </P>
              <FanoFigure />
            </>
          ),
        },
        {
          id: 'feedback',
          title: t('Realimentación', 'Feedback'),
          body: (
            <>
              <P>
                {t(
                  r`En un BEC con realimentación sin ruido, el transmisor puede limitarse a retransmitir cada bit borrado hasta que llegue. Cada bit consume $1/(1-p)$ usos del canal en promedio y alcanza la tasa $1-p=C$ sin ninguna codificación de bloque.`,
                  r`On a BEC with noiseless feedback, the transmitter can simply retransmit every erased bit until it arrives. Each bit takes $1/(1-p)$ channel uses on average, reaching rate $1-p=C$ with no block coding at all.`,
                )}
              </P>
              <P>
                {t(
                  r`La realimentación puede simplificar drásticamente la codificación, aunque nunca aumenta la capacidad de un canal discreto sin memoria.`,
                  r`Feedback can dramatically simplify coding, though it never increases the capacity of a discrete memoryless channel.`,
                )}
              </P>
              <Slip>
                {t(
                  r`Esto vale para canales sin memoria. Cuando los estados del canal están correlacionados o varían con el tiempo por desvanecimiento, la realimentación permite adaptar la potencia a la calidad del canal y aumentar la capacidad ([lección 9](/fast-fading#csit)).`,
                  r`This holds for memoryless channels. When channel states are correlated or fade over time, feedback lets the transmitter adapt power to channel quality and increase capacity ([lesson 9](/fast-fading#csit)).`,
                )}
              </Slip>
            </>
          ),
        },
      ]}
    />
  )
}
