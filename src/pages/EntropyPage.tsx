import { Ask, Derivation, Result, Slip } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, P } from '@/components/Tex.tsx'
import {
  JointEntropyFigure,
  MaxEntropyFigure,
  SymbolWeightsFigure,
} from '@/figures/entropy.tsx'
import { useLocale } from '@/lib/locale-context.ts'

const r = String.raw

export function EntropyPage() {
  const { t } = useLocale()
  return (
    <Lesson
      lead={t(
        "Supongamos que una estación meteorológica en el desierto informa de sol el 99% del tiempo y de lluvia el 1%. Oír 'sol' confirma lo que ya esperabas; oír 'lluvia' aporta mucha más información. La entropía mide la información media por símbolo.",
        "Suppose a desert weather station reports sun 99% of the time and rain 1%. Hearing 'sun' confirms what you already expected; hearing 'rain' tells you far more. Entropy measures the average information per symbol.",
      )}
      sections={[
        {
          id: 'surprise',
          title: t('Información y sorpresa', 'Information and surprise'),
          body: (
            <>
              <P>
                {t(
                  r`Un suceso con probabilidad $p$ aporta $\log_2(1/p)$ bits de información. Una moneda equilibrada ($p=\frac12$) da 1 bit, un suceso de uno entre 1024 da 10 bits y un suceso seguro ($p=1$) da 0. Usamos un logaritmo para que los sucesos independientes se sumen: si dos sucesos independientes tienen probabilidades $p$ y $q$, observar ambos tiene probabilidad $pq$ e información $\log_2\frac{1}{pq}=\log_2\frac1p+\log_2\frac1q$.`,
                  r`An outcome with probability $p$ carries $\log_2(1/p)$ bits of information. A fair coin ($p=\frac12$) gives 1 bit, a one-in-1024 outcome gives 10 bits, and a certain outcome ($p=1$) gives 0. We use a logarithm so independent events add: if two independent events have probabilities $p$ and $q$, seeing both has probability $pq$ and information $\log_2\frac{1}{pq}=\log_2\frac1p+\log_2\frac1q$.`,
                )}
              </P>
              <P>
                {t(
                  r`Para una fuente que emite el símbolo $x_i$ con probabilidad $p_i$, la **entropía** $H(X)$ es la información media por símbolo:`,
                  r`For a source that emits symbol $x_i$ with probability $p_i$, the **entropy** $H(X)$ is the average information per symbol:`,
                )}
              </P>
              <Result
                name={t('Entropía', 'Entropy')}
                tex={r`H(X) = \sum_i p_i \log_2 \frac{1}{p_i}\ \text{bits}`}
                when={t(
                  r`Por convenio $0\log_2(1/0)=0$, ya que $\lim_{p\to0}p\log_2(1/p)=0$.`,
                  r`By convention $0\log_2(1/0)=0$, since $\lim_{p\to0}p\log_2(1/p)=0$.`,
                )}
              />
              <P>
                {t(
                  r`Ajusta los pesos de los símbolos más abajo. Los símbolos poco frecuentes aportan más bits cada vez que aparecen, mientras que los frecuentes aparecen más a menudo; la media alcanza su máximo de $\log_2 4=2$ bits cuando los cuatro símbolos son equiprobables.`,
                  r`Adjust the symbol weights below. Rare symbols carry more bits each time they occur, while common symbols occur more often; the average reaches its peak of $\log_2 4=2$ bits when all four symbols are equally likely.`,
                )}
              </P>
              <SymbolWeightsFigure />
              <P>
                {t(
                  r`Para una fuente binaria con probabilidades $p$ y $1-p$, la entropía es la **función de entropía binaria** $F(p)$:`,
                  r`For a binary source with probabilities $p$ and $1-p$, entropy is the **binary entropy function** $F(p)$:`,
                )}
              </P>
              <Eq>{r`F(p) = p\log_2\frac1p + (1-p)\log_2\frac{1}{1-p}, \qquad F(0)=F(1)=0,\quad F(\tfrac12)=1`}</Eq>
              <P>
                {t(
                  r`Valores útiles de referencia: $F(0.1)\approx 0.469$, $F(0.11)\approx 0.500$, $F(0.2)\approx 0.722$ y $F(0.25)\approx 0.811$.`,
                  r`Useful reference values: $F(0.1)\approx 0.469$, $F(0.11)\approx 0.500$, $F(0.2)\approx 0.722$, and $F(0.25)\approx 0.811$.`,
                )}
              </P>
            </>
          ),
        },
        {
          id: 'inequalities',
          title: t('Tres desigualdades clave', 'Three core inequalities'),
          body: (
            <>
              <P>
                {t(
                  r`La mayoría de las cotas de capacidad y compresión se deducen de tres desigualdades:`,
                  r`Most capacity and compression bounds follow from three inequalities:`,
                )}
              </P>
              <P>
                {t(
                  r`**Cota del logaritmo.** Como $\ln x$ es cóncava, queda siempre por debajo de su recta tangente en $x=1$: $\ln x \le x-1$, con igualdad solo en $x=1$.`,
                  r`**Logarithm bound.** Because $\ln x$ is concave, it stays below its tangent line at $x=1$: $\ln x \le x-1$, with equality only at $x=1$.`,
                )}
              </P>
              <P>
                {t(
                  r`**Desigualdad de Jensen.** Para cualquier función convexa $g$, la media de $g(X)$ es al menos $g$ evaluada en la media: $\E[g(X)] \ge g(\E[X])$. Para una función cóncava como $\log$, la desigualdad se invierte. La igualdad se da solo si $X$ es constante o si $g$ es lineal sobre los valores que toma $X$.`,
                  r`**Jensen's inequality.** For any convex function $g$, the average of $g(X)$ is at least $g$ evaluated at the average: $\E[g(X)] \ge g(\E[X])$. For a concave function such as $\log$, the inequality reverses. Equality holds only if $X$ is constant or $g$ is linear across the values $X$ takes.`,
                )}
              </P>
              <P>
                {t(
                  r`**Desigualdad de Gibbs.** Medir una fuente $p$ con cualquier otra distribución $q$ solo puede aumentar la longitud media de palabra código:`,
                  r`**Gibbs's inequality.** Measuring a source $p$ with any other distribution $q$ can only increase the average codeword length:`,
                )}
              </P>
              <Result
                name={t('Desigualdad de Gibbs', "Gibbs's inequality")}
                tex={r`\sum_i p_i\log\frac{1}{p_i} \;\le\; \sum_i p_i\log\frac{1}{q_i}`}
                when={t(
                  r`La igualdad se cumple solo cuando $q=p$. El exceso es la divergencia de Kullback-Leibler $D(p\,\|\,q)=\sum_i p_i\log\frac{p_i}{q_i}\ge 0$.`,
                  r`Equality holds only when $q=p$. The excess is the Kullback-Leibler divergence $D(p\,\|\,q)=\sum_i p_i\log\frac{p_i}{q_i}\ge 0$.`,
                )}
              />
              <Derivation
                title={t(
                  'Demostración a partir de la cota del logaritmo',
                  'Proof from the logarithm bound',
                )}
                steps={[
                  {
                    say: t(
                      r`Escribe $-D(p\,\|\,q)$ y aplica $\ln x \le x-1$ con $x = q_i/p_i$ sobre todos los símbolos con $p_i>0$.`,
                      r`Write $-D(p\,\|\,q)$ and apply $\ln x \le x-1$ with $x = q_i/p_i$ over all symbols with $p_i>0$.`,
                    ),
                    tex: r`\begin{aligned}-D(p\|q)&=\frac{1}{\ln 2}\sum_i p_i\ln\frac{q_i}{p_i}\\&\le \frac{1}{\ln 2}\sum_i p_i\left(\frac{q_i}{p_i}-1\right)\end{aligned}`,
                  },
                  {
                    say: t(
                      r`Como $\sum_{p_i>0} q_i \le 1$ y $\sum_{p_i>0} p_i = 1$, la diferencia es menor o igual que cero.`,
                      r`Since $\sum_{p_i>0} q_i \le 1$ and $\sum_{p_i>0} p_i = 1$, the difference is at most zero.`,
                    ),
                    tex: r`\frac{1}{\ln 2}\Big(\sum_i q_i - \sum_i p_i\Big)\le 0`,
                  },
                ]}
              />
              <Slip>
                {t(
                  r`$D(p\,\|\,q)$ es asimétrica: intercambiar $p$ y $q$ puede cambiar su valor. Además es infinita si $q_i=0$ para algún símbolo con $p_i>0$.`,
                  r`$D(p\,\|\,q)$ is asymmetric: swapping $p$ and $q$ can change its value. It is also infinite if $q_i=0$ for any symbol with $p_i>0$.`,
                )}
              </Slip>
            </>
          ),
        },
        {
          id: 'maximum',
          title: t('Entropía máxima', 'Maximum entropy'),
          body: (
            <>
              <P>
                {t(
                  r`Tomar $q_i=1/N$ en la desigualdad de Gibbs da $H(X)\le \log_2 N$ para cualquier fuente de $N$ símbolos, con igualdad solo para la distribución uniforme.`,
                  r`Setting $q_i=1/N$ in Gibbs's inequality gives $H(X)\le \log_2 N$ for any source on $N$ symbols, with equality only for the uniform distribution.`,
                )}
              </P>
              <P>
                {t(
                  r`Con una restricción se aplica la misma idea. Supongamos que el símbolo $i$ tiene valor numérico $z_i$ y que la media $\sum_i p_i z_i = \mu$ está fijada. La distribución de máxima entropía sujeta a esa media es exponencial en $z_i$:`,
                  r`With a constraint, the same idea applies. Suppose symbol $i$ has numerical value $z_i$ and the mean $\sum_i p_i z_i = \mu$ is fixed. The distribution with the highest entropy subject to that mean is exponential in $z_i$:`,
                )}
              </P>
              <Result
                name={t(
                  'Entropía máxima con media fija',
                  'Maximum entropy with a fixed mean',
                )}
                tex={t(
                  r`p_i = \frac{e^{\beta z_i}}{\sum_j e^{\beta z_j}}, \qquad \beta \text{ elegido tal que } \sum_i p_i z_i=\mu`,
                  r`p_i = \frac{e^{\beta z_i}}{\sum_j e^{\beta z_j}}, \qquad \beta \text{ chosen so that } \sum_i p_i z_i=\mu`,
                )}
                when={t(
                  r`En $\beta=0$ la distribución es uniforme. Cuando $\beta\to\infty$, toda la masa se concentra en el mayor $z_i$.`,
                  r`At $\beta=0$ the distribution is uniform. As $\beta\to\infty$, all mass concentrates on the largest $z_i$.`,
                )}
              />
              <MaxEntropyFigure />
              <Derivation
                title={t(
                  'Deducción con multiplicadores de Lagrange',
                  'Lagrange multiplier derivation',
                )}
                steps={[
                  {
                    say: t(
                      'Maximiza la entropía en nats con multiplicadores para la normalización y la restricción de media.',
                      'Maximize entropy in nats with multipliers for normalization and the mean constraint.',
                    ),
                    tex: r`\begin{aligned}\mathcal L = -\sum_i p_i\ln p_i&-\alpha\Big(\sum_i p_i-1\Big)\\&+\beta\Big(\sum_i p_i z_i-\mu\Big)\end{aligned}`,
                  },
                  {
                    say: t(
                      'Iguala a cero cada derivada parcial respecto a $p_i$.',
                      'Set each partial derivative with respect to $p_i$ to zero.',
                    ),
                    tex: r`-\ln p_i-1-\alpha+\beta z_i=0 \;\Rightarrow\; p_i\propto e^{\beta z_i}`,
                  },
                  {
                    say: t(
                      r`Al normalizar se elimina $\alpha$. Siempre que $\mu$ esté estrictamente entre el mínimo y el máximo de $z_i$, todos los símbolos conservan probabilidad positiva (a diferencia de maximizar la diversidad de Gini $1-\sum p_i^2$, que produce una recta recortada y puede asignar probabilidad cero).`,
                      r`Normalizing eliminates $\alpha$. Whenever $\mu$ lies strictly between the minimum and maximum of $z_i$, every symbol retains positive probability (unlike maximizing Gini diversity $1-\sum p_i^2$, which produces a clipped line that can assign zero probability).`,
                    ),
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'joint',
          title: t(
            'Entropía conjunta e información mutua',
            'Joint entropy and mutual information',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Un par $(X,Y)$ tiene entropía conjunta $H(X,Y)$. Aplicar la desigualdad de Gibbs frente a la distribución producto $q(x,y)=p(x)p(y)$ da la **cota de independencia**:`,
                  r`A pair $(X,Y)$ has joint entropy $H(X,Y)$. Applying Gibbs's inequality against the product distribution $q(x,y)=p(x)p(y)$ gives the **independence bound**:`,
                )}
              </P>
              <Eq>{r`H(X,Y)\le H(X)+H(Y),`}</Eq>
              <P>
                {t(
                  r`con igualdad solo cuando $X$ e $Y$ son independientes. La diferencia es la **información mutua** $I(X;Y)$: la reducción de incertidumbre sobre $X$ tras observar $Y$ (o, de forma equivalente, sobre $Y$ tras observar $X$).`,
                  r`with equality only when $X$ and $Y$ are independent. The difference is the **mutual information** $I(X;Y)$: the reduction in uncertainty about $X$ after observing $Y$ (or equivalently, about $Y$ after observing $X$).`,
                )}
              </P>
              <Result
                name={t('Información mutua', 'Mutual information')}
                tex={r`\begin{aligned} I(X;Y) &= H(X)+H(Y)-H(X,Y)\\ &= H(X)-H(X|Y)\\ &= H(Y)-H(Y|X)\;\ge 0\end{aligned}`}
              />
              <P>
                {t(
                  r`Las entropías condicionales se obtienen de la regla de la cadena $H(X,Y)=H(X)+H(Y|X)$, donde $H(Y|X)=\sum_x p(x)\,H(Y|X{=}x)$ es la entropía media de $Y$ dado $X$.`,
                  r`The conditional entropies follow from the chain rule $H(X,Y)=H(X)+H(Y|X)$, where $H(Y|X)=\sum_x p(x)\,H(Y|X{=}x)$ is the average entropy of $Y$ given $X$.`,
                )}
              </P>
              <JointEntropyFigure />
              <Ask
                question={t(
                  r`Fija $\Pr(Y=1\mid X=0)=0.3$ y $\Pr(Y=1\mid X=1)=0.3$. ¿Qué le ocurre a $I(X;Y)$?`,
                  r`Set $\Pr(Y=1\mid X=0)=0.3$ and $\Pr(Y=1\mid X=1)=0.3$. What happens to $I(X;Y)$?`,
                )}
                options={[
                  {
                    text: t(
                      'Cae a 0, porque Y es independiente de X.',
                      'It drops to 0, because Y is independent of X.',
                    ),
                    right: true,
                    reply: t(
                      r`Ambas distribuciones condicionales de $Y$ son idénticas, así que observar $Y$ no aporta información sobre $X$ y $H(X,Y)=H(X)+H(Y)$.`,
                      r`Both conditional distributions of $Y$ are identical, so observing $Y$ gives no information about $X$ and $H(X,Y)=H(X)+H(Y)$.`,
                    ),
                  },
                  {
                    text: t('Pasa a ser 0.3 bits.', 'It becomes 0.3 bits.'),
                    reply: t(
                      r`0.3 es una probabilidad. $I(X;Y)$ mide cuánto depende la distribución de $Y$ de $X$, y aquí no depende de $X$ en absoluto.`,
                      r`0.3 is a probability. $I(X;Y)$ measures how much the distribution of $Y$ depends on $X$, and here it does not depend on $X$ at all.`,
                    ),
                  },
                  {
                    text: t('Es igual a H(Y).', 'It equals H(Y).'),
                    reply: t(
                      r`Eso exige $H(Y|X)=0$, es decir, que $X$ determine $Y$ con certeza.`,
                      r`That requires $H(Y|X)=0$, meaning $X$ determines $Y$ with certainty.`,
                    ),
                  },
                ]}
              />
              <Slip>
                {t(
                  r`Condicionar reduce la entropía en promedio ($H(X|Y)\le H(X)$), pero para una observación concreta $y$, $H(X|Y{=}y)$ puede ser mayor que $H(X)$.`,
                  r`Conditioning reduces entropy on average ($H(X|Y)\le H(X)$), but for a specific observation $y$, $H(X|Y{=}y)$ can be larger than $H(X)$.`,
                )}
              </Slip>
            </>
          ),
        },
        {
          id: 'grouping',
          title: t('La propiedad de agrupamiento', 'The grouping property'),
          body: (
            <>
              <P>
                {t(
                  r`Puedes revelar un símbolo en dos etapas: primero anuncias si es $x_1$ (con un coste de $F(p_1)$ bits) y, si no lo es (probabilidad $1-p_1$), anuncias cuál de los $N-1$ símbolos restantes ha salido. Los bits medios se suman:`,
                  r`You can reveal a symbol in two stages: first announce whether it is $x_1$ (costing $F(p_1)$ bits), and if it is not (probability $1-p_1$), announce which of the remaining $N-1$ symbols occurred. The average bits add:`,
                )}
              </P>
              <Result
                name={t('Propiedad de agrupamiento', 'Grouping property')}
                tex={r`\begin{aligned}H(p_1,\dots,p_N)&=F(p_1)\\&\quad+(1-p_1)\,H\!\left(\tfrac{p_2}{1-p_1},\dots,\tfrac{p_N}{1-p_1}\right)\end{aligned}`}
              />
              <P>
                {t(
                  r`Como los $N-1$ símbolos restantes tienen entropía como mucho $\log_2(N-1)$, conocer una probabilidad $p_1$ acota de inmediato la entropía total:`,
                  r`Because the remaining $N-1$ symbols have entropy at most $\log_2(N-1)$, knowing one probability $p_1$ immediately bounds the total entropy:`,
                )}
              </P>
              <Eq>{r`H(X)\le F(p_1)+(1-p_1)\log_2(N-1)`}</Eq>
              <P>
                {t(
                  r`Esta cota se convierte en la desigualdad de Fano en la [lección 4](/coding-theorem#converse).`,
                  r`This bound becomes Fano's inequality in [lesson 4](/coding-theorem#converse).`,
                )}
              </P>
              <P>
                {t(
                  r`La entropía de Shannon es un caso particular ($\alpha\to1$) de la entropía de Rényi $H_\alpha=\frac{1}{1-\alpha}\log_2\sum_i p_i^\alpha$, que también incluye la entropía de colisión $H_2=-\log_2\sum_i p_i^2$. Solo en el límite $\alpha\to1$ se cumple la regla de la cadena, y por eso la entropía de Shannon gobierna la compresión y la capacidad de canal.`,
                  r`Shannon entropy is a special case ($\alpha\to1$) of the Rényi entropy $H_\alpha=\frac{1}{1-\alpha}\log_2\sum_i p_i^\alpha$, which also includes collision entropy $H_2=-\log_2\sum_i p_i^2$. Only at $\alpha\to1$ does the chain rule hold, which is why Shannon entropy governs compression and channel capacity.`,
                )}
              </P>
            </>
          ),
        },
      ]}
    />
  )
}
