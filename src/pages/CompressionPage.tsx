import { Ask, Derivation, Result, Slip } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import {
  BlockCodingFigure,
  KraftFigure,
  SphereHardeningFigure,
  TypicalSetFigure,
} from '@/figures/compression.tsx'
import { useLocale } from '@/lib/locale-context.ts'

const r = String.raw

export function CompressionPage() {
  const { t } = useLocale()
  return (
    <Lesson
      lead={t(
        'Asignar palabras código cortas a los símbolos frecuentes y largas a los poco frecuentes reduce la tasa media de bits. La entropía es el límite exacto sin pérdidas.',
        'Assigning short codewords to common symbols and long codewords to rare ones reduces the average bit rate. Entropy is the exact lossless limit.',
      )}
      sections={[
        {
          id: 'prefix',
          title: t(
            'Códigos prefijo y presupuesto de Kraft',
            'Prefix codes and the Kraft budget',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Para decodificar un flujo en cuanto termina cada palabra código, ninguna palabra código puede ser prefijo de otra. Un código así se llama **código prefijo**. Elegir $0$ (longitud 1) excluye cualquier cadena más larga que empiece por $0$, eliminando la mitad del árbol binario; en general, una palabra código de longitud $\ell$ excluye una fracción $2^{-\ell}$ del árbol, así que esas fracciones suman como mucho 1.`,
                  r`To decode a stream immediately as each codeword ends, no codeword may be a prefix of another. Such a code is **prefix-free**. Picking $0$ (length 1) excludes every longer string starting with $0$, removing half of the binary tree; in general, a codeword of length $\ell$ excludes a fraction $2^{-\ell}$ of the tree, so these fractions can sum to at most 1.`,
                )}
              </P>
              <Result
                name={t(
                  'Desigualdad de Kraft-McMillan',
                  'Kraft-McMillan inequality',
                )}
                tex={r`\sum_i 2^{-\ell_i}\le 1`}
                when={t(
                  r`Condición necesaria para cualquier código unívocamente decodificable y suficiente para construir un código prefijo con longitudes $\ell_i$. Permitir códigos con anticipación nunca supera al mejor código prefijo.`,
                  r`Necessary for any uniquely decodable code, and sufficient to build a prefix-free code with lengths $\ell_i$. Allowing look-ahead codes never beats the best prefix-free code.`,
                )}
              />
              <KraftFigure />
              <Ask
                question={t(
                  '¿Qué longitudes de palabra código pueden formar un código prefijo binario para cinco símbolos?',
                  'Which codeword lengths can form a binary prefix-free code for five symbols?',
                )}
                options={[
                  {
                    text: '1, 2, 3, 4, 4',
                    right: true,
                    reply: t(
                      r`$\frac12+\frac14+\frac18+\frac1{16}+\frac1{16}=1$, agotando con exactitud el presupuesto de Kraft.`,
                      r`$\frac12+\frac14+\frac18+\frac1{16}+\frac1{16}=1$, using the Kraft budget exactly.`,
                    ),
                  },
                  {
                    text: '1, 2, 2, 3, 3',
                    reply: t(
                      r`$\frac12+\frac14+\frac14=1$ ya llena el presupuesto y aún quedan dos símbolos por asignar.`,
                      r`$\frac12+\frac14+\frac14=1$ already fills the budget with two symbols left over.`,
                    ),
                  },
                  {
                    text: '2, 2, 2, 2, 5',
                    reply: t(
                      r`Cuatro palabras código de longitud 2 ya suman 1 y no dejan hueco para una quinta.`,
                      r`Four codewords of length 2 already sum to 1, leaving no room for a fifth.`,
                    ),
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'bound',
          title: t(
            'Cota de entropía y código de Huffman',
            'Entropy lower bound and Huffman coding',
          ),
          body: (
            <>
              <Result
                name={t(
                  'Cota inferior de la longitud media',
                  'Lower bound on average length',
                )}
                tex={r`\bar L=\sum_i p_i\ell_i \;\ge\; H(X)`}
                when={t(
                  r`La igualdad se cumple solo cuando $\ell_i=\log_2(1/p_i)$ es entero para cada símbolo, es decir, cuando todas las $p_i$ son potencias de $\frac12$.`,
                  r`Equality holds only when $\ell_i=\log_2(1/p_i)$ is an integer for every symbol, i.e. all $p_i$ are powers of $\frac12$.`,
                )}
              />
              <Derivation
                title={t(
                  'Demostración en tres líneas con Gibbs y Kraft',
                  'Three-line proof from Gibbs and Kraft',
                )}
                steps={[
                  {
                    say: t(
                      r`Define una distribución válida $q_i$ a partir de las longitudes, con $S=\sum_j 2^{-\ell_j}\le 1$.`,
                      r`Define a valid distribution $q_i$ from the lengths, with $S=\sum_j 2^{-\ell_j}\le 1$.`,
                    ),
                    tex: r`q_i=\frac{2^{-\ell_i}}{S}\quad\Rightarrow\quad \ell_i=\log_2\frac{1}{q_i}-\log_2 S`,
                  },
                  {
                    say: t(
                      'Toma la esperanza respecto a la fuente $p$.',
                      'Take the expectation over the source $p$.',
                    ),
                    tex: r`\bar L=\sum_i p_i\log_2\frac1{q_i}+\log_2\frac1S`,
                  },
                  {
                    say: t(
                      r`El primer término es al menos $H(X)$ por la desigualdad de Gibbs, y $\log_2(1/S)\ge 0$ por Kraft.`,
                      r`The first term is at least $H(X)$ by Gibbs's inequality, and $\log_2(1/S)\ge 0$ by Kraft.`,
                    ),
                  },
                ]}
              />
              <P>
                {t(
                  r`El algoritmo de **Huffman** construye un código prefijo óptimo: fusiona repetidamente los dos símbolos de menor probabilidad en un único nodo combinado hasta que quede una sola raíz y luego asigna 0 y 1 a las ramas del árbol. Su longitud media cumple siempre $H(X)\le\bar L<H(X)+1$.`,
                  r`The **Huffman** algorithm constructs an optimal prefix code: repeatedly merge the two lowest-probability symbols into one combined node until one root remains, then assign 0 and 1 along the tree branches. Its average length always satisfies $H(X)\le\bar L<H(X)+1$.`,
                )}
              </P>
              <P>
                {t(
                  r`El redondeo añade menos de 1 bit por palabra código, lo cual pesa cuando la entropía es baja. Una fuente binaria con $\Pr(1)=0.1$ tiene $H(X)=0.469$ bits/símbolo, pero cualquier código símbolo a símbolo gasta 1 bit por símbolo. Codificar bloques de $N$ símbolos reparte ese sobrecoste entre todo el bloque:`,
                  r`Rounding adds less than 1 bit per codeword, which matters when entropy is small. A binary source with $\Pr(1)=0.1$ has $H(X)=0.469$ bits/symbol, yet any single-symbol code must spend 1 bit per symbol. Coding blocks of $N$ symbols amortizes the overhead across the block:`,
                )}
              </P>
              <Eq>{r`H(X)\;\le\;\frac{\bar L_N}{N}\;<\;H(X)+\frac1N`}</Eq>
              <BlockCodingFigure />
            </>
          ),
        },
        {
          id: 'large-numbers',
          title: t(
            'Concentración y endurecimiento de esferas',
            'Concentration of averages and sphere hardening',
          ),
          body: (
            <>
              <P>
                {t(
                  r`Al crecer la longitud de bloque $N$, los promedios se vuelven muy predecibles. Para $N$ muestras independientes de media $\mu$ y varianza $\sigma^2$, la media muestral $\hat\mu$ tiene varianza $\sigma^2/N$, y la desigualdad de Chebyshev acota las desviaciones:`,
                  r`As block length $N$ grows, averages become sharply predictable. For $N$ independent samples with mean $\mu$ and variance $\sigma^2$, the sample mean $\hat\mu$ has variance $\sigma^2/N$, and Chebyshev's inequality bounds deviations:`,
                )}
              </P>
              <Eq>{r`\Pr\big(|\hat\mu-\mu|>\delta\big)\le\frac{\sigma^2}{N\delta^2}`}</Eq>
              <P>
                {t(
                  r`Para variables acotadas o gaussianas, la cola real decae exponencialmente con $N$, de modo que duplicar $N$ eleva aproximadamente al cuadrado una probabilidad de fallo pequeña.`,
                  r`For bounded or Gaussian variables the true tail decays exponentially in $N$, so doubling $N$ roughly squares a small failure probability.`,
                )}
              </P>
              <P>
                {t(
                  r`Los vectores de ruido gaussiano lo muestran geométricamente. Una sola muestra $w_n\sim\mathcal N(0,\sigma^2)$ fluctúa mucho, pero con $N$ muestras independientes el promedio cuadrático $\frac1N\sum_{n=1}^N w_n^2$ se concentra estrechamente en torno a $\sigma^2$. La norma del vector $\|\mathbf w\|=\sqrt{\sum w_n^2}$ se concentra así en una capa delgada de radio $\sqrt{N}\,\sigma$. Este fenómeno se conoce como **endurecimiento de esferas**.`,
                  r`Gaussian noise vectors illustrate this geometrically. One sample $w_n\sim\mathcal N(0,\sigma^2)$ fluctuates widely, but for $N$ independent samples the average squared amplitude $\frac1N\sum_{n=1}^N w_n^2$ concentrates tightly around $\sigma^2$. The vector length $\|\mathbf w\|=\sqrt{\sum w_n^2}$ therefore concentrates on a thin shell of radius $\sqrt{N}\,\sigma$. This phenomenon is **sphere hardening**.`,
                )}
              </P>
              <SphereHardeningFigure />
            </>
          ),
        },
        {
          id: 'typical',
          title: t('Secuencias típicas', 'Typical sequences'),
          body: (
            <>
              <P>
                {t(
                  r`Aplicar la ley de los grandes números a la variable aleatoria $\log_2\frac1{p(X_n)}$ muestra que la sorpresa por símbolo de un bloque de $N$ símbolos converge a la entropía:`,
                  r`Applying the law of large numbers to the random variable $\log_2\frac1{p(X_n)}$ shows that the per-symbol surprise of an $N$-symbol block converges to the entropy:`,
                )}
              </P>
              <Eq>{r`\frac1N\log_2\frac{1}{p(\mathbf x)}=\frac1N\sum_{n=1}^N\log_2\frac1{p(x_n)}\;\longrightarrow\;H(X)`}</Eq>
              <P>
                {t(
                  r`Fija una tolerancia pequeña $\delta>0$ y llama **típica** a una secuencia si $\frac1N\log_2\frac1{p(\mathbf x)}$ queda a menos de $\delta$ de $H(X)$. Con $N$ grande, casi toda secuencia generada cae en este conjunto típico, y cada secuencia de su interior tiene casi la misma probabilidad $2^{-NH(X)}$. Como sus probabilidades suman casi 1, debe haber aproximadamente $2^{NH(X)}$ secuencias típicas (salvo factores de $2^{\pm N\delta}$).`,
                  r`Fix a small tolerance $\delta>0$ and call a sequence **typical** if $\frac1N\log_2\frac1{p(\mathbf x)}$ lies within $\delta$ of $H(X)$. Almost every sequence generated at large $N$ falls in this typical set, and every sequence inside it has nearly the same probability $2^{-NH(X)}$. Because their probabilities sum to almost 1, there must be roughly $2^{NH(X)}$ typical sequences (within factors of $2^{\pm N\delta}$).`,
                )}
              </P>
              <Result
                name={t(
                  'Propiedad de equipartición asintótica (AEP)',
                  'Asymptotic equipartition property (AEP)',
                )}
                tex={t(
                  r`p(\mathbf x)\approx 2^{-NH(X)},\qquad \text{número de secuencias típicas}\approx 2^{NH(X)}`,
                  r`p(\mathbf x)\approx 2^{-NH(X)},\qquad \text{number of typical sequences}\approx 2^{NH(X)}`,
                )}
                when={t(
                  r`Fuente sin memoria, $N$ grande y $\delta$ pequeño. Cuando $H(X)<\log_2 N_x$ y $\delta<\log_2 N_x - H(X)$, las secuencias típicas forman una fracción despreciable del total de $N_x^N$ secuencias.`,
                  r`Memoryless source, large $N$, small $\delta$. When $H(X)<\log_2 N_x$ and $\delta<\log_2 N_x - H(X)$, typical sequences form a vanishing fraction of all $N_x^N$ sequences.`,
                )}
              />
              <TypicalSetFigure />
              <Slip>
                {t(
                  r`La secuencia individual más probable no suele ser típica. Con $\Pr(1)=0.2$ y $N=1000$, la secuencia todo ceros tiene la mayor probabilidad individual ($0.8^{1000}$), pero casi cualquier secuencia que extraigas tendrá cerca de 200 unos.`,
                  r`The single most probable sequence is usually not typical. For $\Pr(1)=0.2$ and $N=1000$, the all-zero sequence has the highest individual probability ($0.8^{1000}$), yet almost every sequence you draw has close to 200 ones.`,
                )}
              </Slip>
            </>
          ),
        },
        {
          id: 'theorem',
          title: t(
            'El teorema de codificación de fuente',
            'The source coding theorem',
          ),
          body: (
            <>
              <P>
                {t(
                  r`La tipicidad proporciona un código de bloque sin pérdidas directo:`,
                  r`Typicality yields a direct lossless block code:`,
                )}
              </P>
              <List
                items={[
                  t(
                    r`Si $\mathbf x$ es típica, envía $0$ seguido de su índice en el conjunto típico: como mucho $N(H(X)+\delta)+2$ bits.`,
                    r`If $\mathbf x$ is typical, send $0$ followed by its index in the typical set: at most $N(H(X)+\delta)+2$ bits.`,
                  ),
                  t(
                    r`En caso contrario, envía $1$ seguido del bloque sin comprimir: como mucho $N\log_2 N_x+2$ bits.`,
                    r`Otherwise, send $1$ followed by the uncompressed block: at most $N\log_2 N_x+2$ bits.`,
                  ),
                ]}
              />
              <P>
                {t(
                  r`La decodificación es exacta y la tasa media por símbolo cumple`,
                  r`Decoding is exact, and the average rate per symbol satisfies`,
                )}
              </P>
              <Eq>
                {t(
                  r`\begin{aligned}\frac{\bar L}{N}\le H(X)&+\delta+\frac2N\\&+\Pr(\text{no típica})\,\log_2N_x\end{aligned}`,
                  r`\begin{aligned}\frac{\bar L}{N}\le H(X)&+\delta+\frac2N\\&+\Pr(\text{not typical})\,\log_2N_x\end{aligned}`,
                )}
              </Eq>
              <P>
                {t(
                  r`Cuando $N\to\infty$, tanto $\frac2N$ como $\Pr(\text{no típica})$ tienden a 0, mientras que $\delta$ puede hacerse arbitrariamente pequeño.`,
                  r`As $N\to\infty$, both $\frac2N$ and $\Pr(\text{not typical})$ go to 0, while $\delta$ can be made arbitrarily small.`,
                )}
              </P>
              <Result
                name={t(
                  'Teorema de codificación de fuente',
                  'Source coding theorem',
                )}
                tex={t(
                  r`\begin{aligned}\text{tasa}>H(X)&:\ \text{sin pérdidas posible}\\\text{tasa}<H(X)&:\ \text{sin pérdidas imposible}\end{aligned}`,
                  r`\begin{aligned}\text{rate}>H(X)&:\ \text{lossless coding possible}\\\text{rate}<H(X)&:\ \text{lossless coding impossible}\end{aligned}`,
                )}
              />
              <P>
                {t(
                  r`Un compresor óptimo elimina toda la redundancia y deja bits de salida que se comportan como lanzamientos independientes de una moneda equilibrada (si no, podrían comprimirse aún más). Por eso las lecciones de codificación de canal suponen bits de mensaje uniformes e independientes.`,
                  r`An optimal compressor removes all redundancy, leaving output bits that behave like independent fair coin flips (otherwise they could be compressed further). That is why the channel coding lessons assume uniform, independent message bits.`,
                )}
              </P>
            </>
          ),
        },
      ]}
    />
  )
}
