import {
  Ask,
  Derivation,
  Result,
  Slip,
  Sub,
  Table,
} from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { CascadeFigure, ChannelExplorerFigure } from '@/figures/channels.tsx'
import { useLocale } from '@/lib/locale-context.ts'

const r = String.raw

export function ChannelsPage() {
  const { t } = useLocale()
  return (
    <Lesson
      lead={t(
        'Un canal ruidoso transforma cada símbolo enviado $X$ en un símbolo recibido aleatorio $Y$. Su capacidad es la máxima información mutua entre entrada y salida sobre todas las distribuciones de entrada.',
        'A noisy channel maps each sent symbol $X$ to a random received symbol $Y$. Its capacity is the maximum mutual information between input and output over all input distributions.',
      )}
      sections={[
        {
          id: 'model',
          title: t(
            'Matrices de transición y entropía condicional',
            'Transition matrices and conditional entropy',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Un **canal discreto sin memoria (DMC)** queda definido por sus probabilidades de transición $p(y|x)$, la probabilidad de recibir $y$ al enviar $x$, con ruido independiente en cada uso. Escrito en forma de matriz con una fila por entrada, cada fila suma 1:`,
                  r`A **discrete memoryless channel (DMC)** is defined by transition probabilities $p(y|x)$, the probability of receiving $y$ when $x$ is sent, with independent noise on each use. Written as a matrix with one row per input, each row sums to 1:`,
                )}
              </P>
              <Eq>{r`\text{BSC: }\begin{bmatrix}1-p&p\\p&1-p\end{bmatrix}\qquad\text{BEC: }\begin{bmatrix}1-p&p&0\\0&p&1-p\end{bmatrix}\qquad\text{Z: }\begin{bmatrix}1&0\\p&1-p\end{bmatrix}`}</Eq>
              <P>
                {t(
                  r`En el canal binario simétrico (BSC), cada bit se invierte con probabilidad $p$. En el canal binario con borrado (BEC), un bit se borra a $?$ con probabilidad $p$, de modo que el receptor sabe qué posiciones fallaron. En el canal Z, el $0$ llega siempre intacto mientras que el $1$ se convierte en $0$ con probabilidad $p$. (Algunos libros trasponen la matriz para que sumen 1 las columnas.)`,
                  r`In the binary symmetric channel (BSC), either bit flips with probability $p$. In the binary erasure channel (BEC), a bit is erased to $?$ with probability $p$, so the receiver knows which positions failed. In the Z-channel, $0$ always arrives intact while $1$ flips to $0$ with probability $p$. (Some textbooks transpose the matrix so columns sum to 1.)`,
                )}
              </P>
              <P>
                {t(
                  r`Dos entropías condicionales separan el ruido del canal de la información perdida:`,
                  r`Two conditional entropies separate channel noise from lost information:`,
                )}
              </P>
              <List
                items={[
                  t(
                    r`$H(Y|X)$ es la incertidumbre en la salida añadida por el ruido del canal cuando se conoce la entrada.`,
                    r`$H(Y|X)$ is the output uncertainty added by channel noise when the input is known.`,
                  ),
                  t(
                    r`La **equivocación** $H(X|Y)$ es la incertidumbre restante sobre la entrada tras observar la salida.`,
                    r`**Equivocation** $H(X|Y)$ is the remaining uncertainty about the input after observing the output.`,
                  ),
                ]}
              />
              <P>
                {t(
                  r`La información mutua puede calcularse como $I(X;Y)=H(X)-H(X|Y)$ o como $H(Y)-H(Y|X)$. La segunda forma suele ser más rápida porque $H(Y|X)$ es la media ponderada de las entropías de las filas.`,
                  r`Mutual information can be evaluated as $I(X;Y)=H(X)-H(X|Y)$ or $H(Y)-H(Y|X)$. The second form is usually faster because $H(Y|X)$ is the weighted average of the row entropies.`,
                )}
              </P>
            </>
          ),
        },
        {
          id: 'capacity',
          title: t('Capacidad de canal', 'Channel capacity'),
          body: (
            <>
              <P>
                {t(
                  r`Las probabilidades de transición $p(y|x)$ vienen fijadas por el medio físico, mientras que el transmisor elige la distribución de entrada $p(x)$. Maximizar $I(X;Y)$ sobre $p(x)$ define la capacidad:`,
                  r`The transition probabilities $p(y|x)$ are fixed by the physical medium, while the transmitter controls the input distribution $p(x)$. Maximizing $I(X;Y)$ over $p(x)$ defines the capacity:`,
                )}
              </P>
              <Result
                name={t(
                  'Capacidad de un canal discreto sin memoria',
                  'Capacity of a discrete memoryless channel',
                )}
                tex={t(
                  r`C=\max_{p(x)} I(X;Y)\ \text{bits/uso}`,
                  r`C=\max_{p(x)} I(X;Y)\ \text{bits/use}`,
                )}
              />
              <ChannelExplorerFigure />
              <P>
                {t(
                  r`En el canal Z con $p=0.5$, la entrada óptima envía $1$ solo el 40% del tiempo: emitir menos unos ruidosos hace más fiables los ceros recibidos. Incluso cuando $p\to 1$, la fracción óptima de unos tiende a $1/e\approx 0.37$ en lugar de cero.`,
                  r`On the Z-channel at $p=0.5$, the optimal input sends $1$ only 40% of the time: sending fewer noisy ones makes received zeros more reliable. Even as $p\to 1$, the optimal fraction of ones approaches $1/e\approx 0.37$ rather than zero.`,
                )}
              </P>
              <Table
                head={[
                  t('Canal', 'Channel'),
                  r`$I(X;Y)$`,
                  t('Capacidad', 'Capacity'),
                  t('Entrada óptima', 'Optimal input'),
                ]}
                rows={[
                  [
                    'BSC',
                    r`$H(Y)-F(p)$`,
                    r`$1-F(p)$`,
                    t('uniforme', 'uniform'),
                  ],
                  ['BEC', r`$(1-p)\,H(X)$`, r`$1-p$`, t('uniforme', 'uniform')],
                  [
                    'Z',
                    r`$F\big(q(1-p)\big)-q\,F(p)$`,
                    r`$\log_2\!\big(1+(1-p)\,p^{\,p/(1-p)}\big)$`,
                    t(r`$q < 0.5$ (menos unos)`, r`$q < 0.5$ (fewer ones)`),
                  ],
                ]}
              />
              <Derivation
                title={t('Capacidad del canal Z', 'Capacity of the Z-channel')}
                steps={[
                  {
                    say: t(
                      r`Sea $q=\Pr(X=1)$ y $s=q(1-p)=\Pr(Y=1)$. Solo la fila 1 tiene entropía distinta de cero.`,
                      r`Let $q=\Pr(X=1)$ and $s=q(1-p)=\Pr(Y=1)$. Only row 1 has nonzero entropy.`,
                    ),
                    tex: r`I=F(s)-q\,F(p)=F(s)-s\,k,\qquad k=\frac{F(p)}{1-p}`,
                  },
                  {
                    say: t(
                      r`Deriva usando $F'(s)=\log_2\frac{1-s}{s}$ e iguala la derivada a cero.`,
                      r`Differentiate using $F'(s)=\log_2\frac{1-s}{s}$ and set the derivative to zero.`,
                    ),
                    tex: r`\log_2\frac{1-s}{s}=k\;\Rightarrow\; s=\frac{1}{1+2^{k}}`,
                  },
                  {
                    say: t(
                      'Sustituye $s$ de nuevo en $I$ y simplifica.',
                      'Substitute $s$ back into $I$ and simplify.',
                    ),
                    tex: r`C=\log_2\!\big(1+2^{-k}\big)=\log_2\!\big(1+(1-p)\,p^{\,p/(1-p)}\big)`,
                  },
                  {
                    say: t(
                      r`En $p=\frac12$, esto da $s=\frac15$, $q=0.4$ y $C=\log_2 1.25=0.322$ bits/uso.`,
                      r`At $p=\frac12$, this gives $s=\frac15$, $q=0.4$, and $C=\log_2 1.25=0.322$ bits/use.`,
                    ),
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'symmetric',
          title: t('Canales simétricos', 'Symmetric channels'),
          body: (
            <>
              <P>
                {t(
                  r`Un canal es **simétrico** si cada fila es una permutación de la primera fila y cada columna es una permutación de la primera columna. Entonces $H(Y|X)$ es igual para toda entrada, y una entrada uniforme produce una salida uniforme, maximizando $H(Y)$ en $\log_2 N_y$.`,
                  r`A channel is **symmetric** if every row is a permutation of the first row and every column is a permutation of the first column. Then $H(Y|X)$ is the same for every input, and a uniform input produces a uniform output, maximizing $H(Y)$ at $\log_2 N_y$.`,
                )}
              </P>
              <Result
                name={t(
                  'Capacidad de un canal simétrico',
                  'Capacity of a symmetric channel',
                )}
                tex={t(
                  r`C=\log_2 N_y-H(\text{una fila})`,
                  r`C=\log_2 N_y-H(\text{one row})`,
                )}
                when={t(
                  'Se alcanza con una distribución de entrada uniforme.',
                  'Achieved by a uniform input distribution.',
                )}
              />
              <P>
                {t(
                  r`Ejemplo: un canal de 4 símbolos donde cada entrada llega intacta o desplazada en +1 (mód 4), cada caso con probabilidad $\frac12$. Cada fila tiene entropía $H(\frac12,\frac12)=1$ bit, así que $C=\log_2 4-1=1$ bit/uso. Aquí incluso puedes alcanzar la capacidad sin codificación usando solo los símbolos 0 y 2, cuyas salidas nunca se solapan.`,
                  r`Example: a 4-symbol channel where each input arrives either intact or shifted by +1 (mod 4), each with probability $\frac12$. Every row has entropy $H(\frac12,\frac12)=1$ bit, so $C=\log_2 4-1=1$ bit/use. Here you can even reach capacity without coding by using only symbols 0 and 2, whose outputs never overlap.`,
                )}
              </P>
              <Slip>
                {t(
                  r`El BEC no es simétrico según esta definición porque la columna de borrado difiere de las otras dos. Su salida solo es uniforme cuando $p=\frac13$, así que $\log_2 3-F(p)$ sobreestima la capacidad para cualquier otro $p$.`,
                  r`The BEC is not symmetric under this definition because the erasure column differs from the other two columns. Its output is uniform only when $p=\frac13$, so $\log_2 3-F(p)$ overestimates capacity for all other $p$.`,
                )}
              </Slip>
              <Ask
                question={t(
                  r`Un canal simétrico de 8 entradas y 8 salidas lleva cada entrada a sí misma (probabilidad $\frac12$) o a una salida errónea concreta (probabilidad $\frac12$). ¿Cuál es su capacidad $C$?`,
                  r`An 8-input, 8-output symmetric channel maps each input either to itself (probability $\frac12$) or to one specific wrong output (probability $\frac12$). What is its capacity $C$?`,
                )}
                options={[
                  {
                    text: t('2 bits/uso', '2 bits/use'),
                    right: true,
                    reply: t(
                      r`$\log_2 8-H(\frac12,\frac12)=3-1=2$ bits/uso.`,
                      r`$\log_2 8-H(\frac12,\frac12)=3-1=2$ bits/use.`,
                    ),
                  },
                  {
                    text: t('1.5 bits/uso', '1.5 bits/use'),
                    reply: t(
                      r`Cada símbolo recibido reduce la entrada a dos candidatos equiprobables, perdiendo $H(\frac12,\frac12)=1$ bit de los 3.`,
                      r`Each received symbol narrows the input down to two equally likely candidates, losing $H(\frac12,\frac12)=1$ bit out of 3.`,
                    ),
                  },
                  {
                    text: t('3 bits/uso', '3 bits/use'),
                    reply: t(
                      r`3 bits es solo $H(Y)$; aún hay que restar la entropía de fila $H(Y|X)=1$ bit.`,
                      r`3 bits is $H(Y)$ alone; you still subtract the row entropy $H(Y|X)=1$ bit.`,
                    ),
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'combine',
          title: t(
            'Canales en serie y en paralelo',
            'Channels in series and in parallel',
          ),
          subsections: [
            {
              id: 'parallel-switched',
              title: t(
                'Canales paralelos y conmutados',
                'Parallel and switched channels',
              ),
            },
          ],
          body: (
            <>
              <P>
                {t(
                  r`**En serie (cadena de Markov).** Si $X\to Y\to Z$ de modo que $Z$ depende de $X$ solo a través de $Y$, posprocesar $Y$ no puede aumentar la información mutua con $X$:`,
                  r`**Series (Markov chain).** If $X\to Y\to Z$ so that $Z$ depends on $X$ only through $Y$, post-processing $Y$ cannot increase mutual information with $X$:`,
                )}
              </P>
              <Result
                name={t(
                  'Desigualdad de procesamiento de datos',
                  'Data processing inequality',
                )}
                tex={r`I(X;Z)\le I(X;Y)`}
              />
              <P>
                {t(
                  r`Encadenar $n$ saltos BSC idénticos con probabilidad de inversión $p$ produce una probabilidad de inversión extremo a extremo de $\frac12\big(1-(1-2p)^n\big)$, que tiende a $\frac12$ al crecer $n$. Si en su lugar cada relé decodifica palabras código largas y las vuelve a codificar, códigos suficientemente largos hacen arbitrariamente pequeña la probabilidad de error total a lo largo de cualquier número fijo de saltos a tasas por debajo de la capacidad de un salto.`,
                  r`Cascading $n$ identical BSC hops with flip probability $p$ yields an end-to-end flip probability of $\frac12\big(1-(1-2p)^n\big)$, which approaches $\frac12$ as $n$ grows. If each relay instead decodes long codewords and re-encodes them, sufficiently long codes make total error probability arbitrarily small across any fixed number of hops at rates below single-hop capacity.`,
                )}
              </P>
              <CascadeFigure />
              <Sub id="parallel-switched">
                {t(
                  'Canales paralelos y conmutados',
                  'Parallel and switched channels',
                )}
              </Sub>
              <P>
                {t(
                  r`Dos canales usados simultáneamente con ruido independiente suman sus capacidades: $C=C_1+C_2$.`,
                  r`Two channels used simultaneously with independent noise add directly: $C=C_1+C_2$.`,
                )}
              </P>
              <P>
                {t(
                  r`Si en cambio el transmisor elige *bien* el canal 1 *bien* el canal 2 en cada uso, y el receptor distingue qué canal se empleó, la propia elección transmite información:`,
                  r`If the transmitter instead chooses *either* channel 1 or channel 2 on each use, and the receiver can tell which channel was used, the choice itself conveys information:`,
                )}
              </P>
              <Eq>{r`2^{C}=2^{C_1}+2^{C_2}`}</Eq>
              <P>
                {t(
                  r`Por ejemplo, conmutar entre dos canales binarios sin ruido ($C_1=C_2=1$) crea 4 símbolos distintos, dando $C=\log_2(2+2)=2$ bits. Añadir un símbolo limpio ($C_2=0$) a un BSC da $C=\log_2(2^{1-F(p)}+1)$, que se mantiene en al menos 1 bit incluso con $p=\frac12$.`,
                  r`For example, switching between two noiseless binary channels ($C_1=C_2=1$) creates 4 distinct symbols, giving $C=\log_2(2+2)=2$ bits. Adding one clean symbol ($C_2=0$) to a BSC gives $C=\log_2(2^{1-F(p)}+1)$, which stays at least 1 bit even when $p=\frac12$.`,
                )}
              </P>
              <Derivation
                title={t(
                  'Capacidad de canales conmutados',
                  'Capacity of a channel switch',
                )}
                steps={[
                  {
                    say: t(
                      r`Usa el canal 1 con probabilidad $a$ y el canal 2 con probabilidad $1-a$. Como el receptor ve qué canal estuvo activo, la elección aporta $F(a)$ bits.`,
                      r`Use channel 1 with probability $a$ and channel 2 with probability $1-a$. Because the receiver sees which channel was active, the choice contributes $F(a)$ bits.`,
                    ),
                    tex: r`I=F(a)+aC_1+(1-a)C_2`,
                  },
                  {
                    say: t(
                      'Iguala a cero la derivada respecto a $a$.',
                      'Set the derivative with respect to $a$ to zero.',
                    ),
                    tex: r`\log_2\frac{1-a}{a}+C_1-C_2=0\;\Rightarrow\; a=\frac{2^{C_1}}{2^{C_1}+2^{C_2}}`,
                  },
                  {
                    say: t(
                      r`Sustituyendo $a$ de nuevo se obtiene $C=\log_2(2^{C_1}+2^{C_2})$.`,
                      r`Substituting $a$ back gives $C=\log_2(2^{C_1}+2^{C_2})$.`,
                    ),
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
