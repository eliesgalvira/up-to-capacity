import { bscCapacity } from '@/domain/coding.ts'
import {
  cascadeFlip,
  mutualInformation,
  zCapacity,
  zChannel,
} from '@/domain/dmc.ts'
import { divergence, entropy, jointEntropies } from '@/domain/entropy.ts'
import {
  awgnBandwidth,
  bpskHard,
  minEbN0,
  widebandLimit,
} from '@/domain/gaussian.ts'
import { bisect, F, fromDb, Q, sum, toDb } from '@/domain/math.ts'
import { svd2 } from '@/domain/mimo.ts'
import { blockRate } from '@/domain/source.ts'
import { uniformRate, waterfill } from '@/domain/waterfill.ts'
import { translator, type Locale } from '@/lib/locale-context.ts'
import type { Problem, ProblemPart } from './problem-types.ts'

const r = String.raw

/** Decimal for LaTeX, trailing zeros removed. */
export function n(x: number, digits = 3): string {
  return String(Number(x.toFixed(digits)))
}

export function count(value: number, unit: string): ProblemPart['answer'] {
  return { kind: 'number', value, unit, digits: 0, whole: true }
}

export function numeric(
  value: number,
  unit: string,
  digits = 3,
): ProblemPart['answer'] {
  return { kind: 'number', value, unit, digits }
}

export const PART_ONE: ReadonlyArray<Problem> = [
  {
    id: 'umbrella',
    title: {
      es: 'Paraguas y lluvia',
      en: 'Umbrellas and rain',
    },
    summary: {
      es: 'Entropía conjunta e información mutua entre dos sucesos binarios.',
      en: 'Joint entropy and mutual information between two binary events.',
    },
    lesson: '/entropy',
    part: 1,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const rain = choose([0.25, 0.5, 0.2, 0.4])
      const wet = choose([0.8, 0.9, 0.75])
      const dry = choose([0.2, 0.1, 0.25])
      const e = jointEntropies([
        [(1 - rain) * (1 - dry), (1 - rain) * dry],
        [rain * (1 - wet), rain * wet],
      ])
      const py = rain * wet + (1 - rain) * dry
      const randomness = rain * F(wet) + (1 - rain) * F(dry)
      return {
        statement: [
          t(
            r`En un pueblo llueve con probabilidad ${n(rain)}. Tu vecino lleva paraguas con probabilidad ${n(wet)} cuando llueve y ${n(dry)} cuando no llueve. Sea $X$ el indicador de lluvia e $Y$ el de paraguas.`,
            r`In a town it rains with probability ${n(rain)}. Your neighbor carries an umbrella with probability ${n(wet)} when it rains and ${n(dry)} when it does not. Let $X$ indicate rain and $Y$ indicate an umbrella.`,
          ),
        ],
        parts: [
          {
            ask: t(r`¿Cuánto vale $H(X)$?`, r`What is $H(X)$?`),
            answer: numeric(e.hx, 'bits'),
            hint: t(
              r`$X$ es binaria, así que evalúa $F(p)$.`,
              r`$X$ is binary, so evaluate $F(p)$.`,
            ),
            solution: [
              {
                say: t(
                  'Aplica directamente la función de entropía binaria:',
                  'Apply the binary entropy function directly:',
                ),
                tex: r`H(X)=F(${n(rain)})=${n(e.hx)}\ \text{bits}`,
              },
            ],
          },
          {
            ask: t(
              r`¿Cuánto vale $H(Y|X)$, la incertidumbre sobre el paraguas dado el tiempo?`,
              r`What is $H(Y|X)$, the uncertainty about the umbrella given the weather?`,
            ),
            answer: numeric(randomness, 'bits'),
            hint: t(
              r`Pondera las dos entropías binarias condicionales por $\Pr(X=1)$ y $\Pr(X=0)$.`,
              r`Weight the two conditional binary entropies by $\Pr(X=1)$ and $\Pr(X=0)$.`,
            ),
            solution: [
              {
                say: t(
                  'Promedia la entropía condicional sobre ambos estados del tiempo:',
                  'Average the conditional entropy over both weather states:',
                ),
                tex: r`H(Y|X)=${n(rain)}\,F(${n(wet)})+${n(1 - rain)}\,F(${n(dry)})=${n(randomness)}`,
              },
            ],
          },
          {
            ask: t(
              r`¿Cuántos bits sobre el tiempo obtienes al observar $Y$?`,
              r`How many bits about the weather do you learn by observing $Y$?`,
            ),
            answer: numeric(e.mi, 'bits'),
            hint: t(
              r`Usa $I(X;Y)=H(Y)-H(Y|X)$ tras calcular $\Pr(Y=1)$.`,
              r`Use $I(X;Y)=H(Y)-H(Y|X)$ after finding $\Pr(Y=1)$.`,
            ),
            solution: [
              {
                say: t(
                  'Calcula la probabilidad marginal de llevar paraguas:',
                  'Find the marginal probability of an umbrella:',
                ),
                tex: r`\Pr(Y=1)=${n(rain)}\cdot${n(wet)}+${n(1 - rain)}\cdot${n(dry)}=${n(py)}`,
              },
              {
                say: t(
                  'Resta $H(Y|X)$ a $H(Y)$:',
                  'Subtract $H(Y|X)$ from $H(Y)$:',
                ),
                tex: r`I(X;Y)=F(${n(py)})-${n(randomness)}=${n(e.hy)}-${n(randomness)}=${n(e.mi)}\ \text{bits}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'wrong-codebook',
    title: {
      es: 'Código desajustado',
      en: 'Mismatched codebook',
    },
    summary: {
      es: 'Bits extra consumidos por un código desajustado, medidos con la divergencia KL.',
      en: 'Extra bits spent by a mismatched code, measured via KL divergence.',
    },
    lesson: '/compression',
    part: 1,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const p = [0.5, 0.25, 0.125, 0.125]
      const lengths = choose([
        [3, 3, 2, 1],
        [2, 1, 3, 3],
        [2, 3, 1, 3],
      ])
      const q = lengths.map((l) => 2 ** -l)
      const h = entropy(p)
      const used = sum(p.map((x, i) => x * (lengths[i] ?? 0)))
      const d = divergence(p, q)
      return {
        statement: [
          t(
            r`Un sensor informa de cuatro estados con probabilidades $\frac12,\frac14,\frac18,\frac18$. Por error utiliza el código prefijo de otro modelo, con longitudes de palabra código ${lengths.join(', ')}.`,
            r`A sensor reports four states with probabilities $\frac12,\frac14,\frac18,\frac18$. By mistake it uses another model's prefix code with codeword lengths ${lengths.join(', ')}.`,
          ),
        ],
        parts: [
          {
            ask: t(
              '¿Cuál es la longitud media en bits por informe?',
              'What is the average length in bits per report?',
            ),
            answer: numeric(used, t('bits/informe', 'bits/report')),
            hint: t(
              'Promedia las longitudes de palabra código con las probabilidades reales.',
              'Average the codeword lengths under the true probabilities.',
            ),
            solution: [
              {
                say: t(
                  'Calcula la longitud media esperada:',
                  'Compute the expected codeword length:',
                ),
                tex: r`\bar L=\tfrac12\cdot${lengths[0] ?? 0}+\tfrac14\cdot${lengths[1] ?? 0}+\tfrac18\cdot${lengths[2] ?? 0}+\tfrac18\cdot${lengths[3] ?? 0}=${n(used)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Cuál es la longitud media mínima alcanzable por un código óptimo?',
              'What is the minimum average length achievable by an optimal code?',
            ),
            answer: numeric(h, t('bits/informe', 'bits/report')),
            hint: t(
              r`Cada probabilidad es una potencia de $\frac12$.`,
              r`Every probability is a power of $\frac12$.`,
            ),
            solution: [
              {
                say: t(
                  r`Las longitudes $\log_2(1/p_i)=1,2,3,3$ alcanzan la entropía exactamente:`,
                  r`Lengths $\log_2(1/p_i)=1,2,3,3$ match the entropy exactly:`,
                ),
                tex: r`H=\tfrac12\cdot1+\tfrac14\cdot2+2\cdot\tfrac18\cdot3=${n(h)}`,
              },
            ],
          },
          {
            ask: t(
              r`El código usado es óptimo para una distribución $q$. ¿Cuánto vale $D(p\,\|\,q)$?`,
              r`The shipped code is optimal for a distribution $q$. What is $D(p\,\|\,q)$?`,
            ),
            answer: numeric(d, 'bits'),
            hint: t(
              r`Como el código cumple Kraft con igualdad, $q_i=2^{-\ell_i}$ y $\bar L = H(p)+D(p\,\|\,q)$.`,
              r`Since the code meets Kraft with equality, $q_i=2^{-\ell_i}$ and $\bar L = H(p)+D(p\,\|\,q)$.`,
            ),
            solution: [
              {
                say: t(
                  r`Resta la entropía a la longitud media real:`,
                  r`Subtract the entropy from the actual average length:`,
                ),
                tex: r`D(p\|q)=${n(used)}-${n(h)}=${n(d)}\ \text{bits}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'pairs',
    title: {
      es: 'Huffman sobre pares de símbolos',
      en: 'Huffman coding on symbol pairs',
    },
    summary: {
      es: 'Bloques de longitud 2 y el umbral donde agrupar en pares deja de ayudar.',
      en: 'Block length 2 and the threshold where pair coding stops helping.',
    },
    lesson: '/compression',
    part: 1,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const p = choose([0.2, 0.1, 0.15, 0.25, 0.3])
      const q = 1 - p
      const rate = blockRate(p, 2)
      return {
        statement: [
          t(
            r`Una fuente binaria sin memoria emite 1 con probabilidad $p=${n(p)}$. Agrupas los símbolos en pares y construyes un código de Huffman para los cuatro pares.`,
            r`A memoryless binary source emits 1 with probability $p=${n(p)}$. You group symbols into pairs and build a Huffman code for the four pairs.`,
          ),
        ],
        parts: [
          {
            ask: t(
              '¿Cuántos bits por símbolo de fuente usa el código de pares?',
              'How many bits per source symbol does the pair code use?',
            ),
            answer: numeric(rate, t('bits/símbolo', 'bits/symbol')),
            hint: t(
              r`Los cuatro pares tienen probabilidades $q^2,\;pq,\;pq,\;p^2$ con $q=1-p$. Divide la longitud media por par entre 2.`,
              r`The four pairs have probabilities $q^2,\;pq,\;pq,\;p^2$ where $q=1-p$. Divide the average pair length by 2.`,
            ),
            solution: [
              {
                say: t(
                  'Al fusionar dos veces los dos pares menos probables salen longitudes 1, 2, 3, 3:',
                  'Merging the two rarest pairs twice yields lengths 1, 2, 3, 3:',
                ),
                tex: r`\bar L=1\cdot${n(q * q, 4)}+2\cdot${n(p * q, 4)}+3\cdot(${n(p * q, 4)}+${n(p * p, 4)})=${n(2 * rate, 4)}`,
              },
              {
                say: t(
                  'Divide entre 2 para obtener bits por símbolo de fuente:',
                  'Divide by 2 to get bits per source symbol:',
                ),
                tex: r`\bar L/2=${n(rate, 4)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Cuál es la tasa mínima alcanzable por cualquier código sin pérdidas?',
              'What is the lowest rate achievable by any lossless code?',
            ),
            answer: numeric(F(p), t('bits/símbolo', 'bits/symbol')),
            hint: t(
              'Aplica el teorema de codificación de fuente.',
              'Use the source coding theorem.',
            ),
            solution: [
              {
                say: t(
                  'El límite sin pérdidas es la entropía de la fuente:',
                  'The lossless limit is the source entropy:',
                ),
                tex: r`F(${n(p)})=${n(F(p), 4)}`,
              },
            ],
          },
          {
            ask: t(
              r`¿Para qué $p < \frac12$ alcanza el código óptimo de pares 1 bit por símbolo?`,
              r`At what $p < \frac12$ does the optimal pair code reach 1 bit per symbol?`,
            ),
            answer: numeric((3 - Math.sqrt(5)) / 2, '', 3),
            hint: t(
              r`Tras la primera fusión los pesos son $q^2$, $pq$ y $p$. La palabra de 1 bit para $q^2$ sobrevive solo mientras $q^2 > p$.`,
              r`After the first merge the weights are $q^2$, $pq$, and $p$. The 1-bit codeword for $q^2$ survives only while $q^2 > p$.`,
            ),
            solution: [
              {
                say: t(
                  r`Fusionar $pq$ y $p^2$ forma un nodo de peso $p$. Cuando $q^2>p$, el par más probable recibe una palabra de 1 bit; cuando $q^2\le p$, la siguiente fusión une $q^2$ y $pq$, dando longitud 2 a los cuatro pares.`,
                  r`Merging $pq$ and $p^2$ forms a node of weight $p$. When $q^2>p$, the most probable pair gets a 1-bit codeword; when $q^2\le p$, the next merge joins $q^2$ and $pq$, giving all four pairs length 2.`,
                ),
              },
              {
                say: t('Iguala ambos pesos:', 'Set the two weights equal:'),
                tex: r`(1-p)^2=p\;\Rightarrow\;p=\frac{3-\sqrt5}{2}=0.382`,
              },
              {
                say: t(
                  r`En $p=0.382$, la fórmula 1-2-3-3 también da $\bar L=2$, por lo que la tasa cambia de forma continua.`,
                  r`At $p=0.382$, the 1-2-3-3 formula also evaluates to $\bar L=2$, so the rate transitions continuously.`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'typical-count',
    title: {
      es: 'Conteo de secuencias típicas',
      en: 'Counting typical sequences',
    },
    summary: {
      es: 'Tamaño y probabilidad del conjunto típico mediante la AEP.',
      en: 'Size and probability of the typical set via AEP.',
    },
    lesson: '/compression',
    part: 1,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const p = choose([0.1, 0.2, 0.05, 0.11])
      const length = choose([1000, 2000, 5000])
      const h = F(p)
      return {
        statement: [
          t(
            r`Una página de fax consta de ${String(length)} píxeles independientes, cada uno negro con probabilidad ${n(p)}.`,
            r`A fax page consists of ${String(length)} independent pixels, each black with probability ${n(p)}.`,
          ),
        ],
        parts: [
          {
            ask: t(
              r`Hay aproximadamente $2^m$ páginas típicas. ¿Cuánto vale $m$?`,
              r`There are roughly $2^m$ typical pages. What is $m$?`,
            ),
            answer: numeric(length * h, '', 0),
            hint: t(
              r`La AEP da aproximadamente $2^{NH(X)}$ secuencias típicas.`,
              r`AEP gives roughly $2^{NH(X)}$ typical sequences.`,
            ),
            solution: [
              {
                say: t(
                  'Multiplica la longitud de bloque por la entropía binaria:',
                  'Multiply block length by binary entropy:',
                ),
                tex: r`m=NH=${String(length)}\cdot${n(h, 4)}=${n(length * h, 0)}`,
              },
            ],
          },
          {
            ask: t(
              r`Las páginas típicas representan aproximadamente una fracción $2^{-s}$ de todas las páginas posibles. ¿Cuánto vale $s$?`,
              r`Typical pages make up roughly a fraction $2^{-s}$ of all possible pages. What is $s$?`,
            ),
            answer: numeric(length * (1 - h), '', 0),
            hint: t(
              r`Hay $2^N$ páginas binarias en total.`,
              r`There are $2^N$ total binary pages.`,
            ),
            solution: [
              {
                say: t(
                  'Divide el número de páginas típicas entre el total de páginas:',
                  'Take the ratio of typical pages to all pages:',
                ),
                tex: r`\frac{2^{NH}}{2^{N}}=2^{-N(1-H)}\;\Rightarrow\;s=${String(length)}\cdot(1-${n(h, 4)})=${n(length * (1 - h), 0)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Qué página concreta tiene la mayor probabilidad?',
              'Which single page has the highest probability?',
            ),
            answer: {
              kind: 'choice',
              options: [
                {
                  text: t(
                    'La página totalmente blanca, y es atípica.',
                    'The all-white page, and it is not typical.',
                  ),
                  right: true,
                  reply: t(
                    r`El blanco es más probable que el negro en cada píxel, así que la página totalmente blanca tiene la mayor probabilidad individual. Las páginas típicas tienen alrededor de ${n(length * p, 0)} píxeles negros y son tan numerosas que concentran casi toda la masa de probabilidad.`,
                    r`White is more likely than black at every pixel, so all-white has the highest individual probability. Typical pages have about ${n(length * p, 0)} black pixels and are so numerous that they carry nearly all the probability mass.`,
                  ),
                },
                {
                  text: t(
                    r`Cualquier página con ${n(length * p, 0)} píxeles negros.`,
                    r`Any page with ${n(length * p, 0)} black pixels.`,
                  ),
                  reply: t(
                    'Esas páginas son típicas, pero cada una por separado es menos probable que la totalmente blanca porque cada píxel negro reduce el producto.',
                    'Those pages are typical, yet each individual one is less likely than the all-white page because every black pixel lowers the product.',
                  ),
                },
                {
                  text: t(
                    'Todas las páginas son igual de probables.',
                    'All pages are equally likely.',
                  ),
                  reply: t(
                    'Las secuencias típicas tienen probabilidades aproximadamente iguales; las atípicas pueden ser mucho más o mucho menos probables.',
                    'Typical sequences have approximately equal probabilities; atypical sequences can be much more or much less likely.',
                  ),
                },
              ],
            },
            hint: t(
              'Compara la probabilidad de un píxel blanco con la de un píxel negro.',
              'Compare the probability of one white pixel to one black pixel.',
            ),
            solution: [
              {
                say: t(
                  r`La página totalmente blanca tiene probabilidad $${n(1 - p)}^{${String(length)}}$. Cambiar cualquier píxel a negro multiplica esa probabilidad por $${n(p)}/${n(1 - p)} < 1$.`,
                  r`The all-white page has probability $${n(1 - p)}^{${String(length)}}$. Flipping any pixel to black multiplies that probability by $${n(p)}/${n(1 - p)} < 1$.`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'fragile-ones',
    title: {
      es: 'Capacidad del canal Z',
      en: 'Z-channel capacity',
    },
    summary: {
      es: 'Entrada uniforme, entrada óptima y límite de pérdidas altas.',
      en: 'Uniform input, optimal input, and the high-loss limit.',
    },
    lesson: '/channels',
    part: 1,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const p = choose([0.5, 0.25, 0.2, 0.4])
      const even = mutualInformation(zChannel(p), [0.5, 0.5])
      const c = zCapacity(p)
      return {
        statement: [
          t(
            r`Un enlace óptico envía un pulso de luz para 1 y oscuridad para 0. La oscuridad siempre llega como 0; un pulso se pierde con probabilidad $p=${n(p)}$ y se lee como 0.`,
            r`An optical link sends a light pulse for 1 and darkness for 0. Darkness always arrives as 0; a pulse is missed with probability $p=${n(p)}$ and read as 0.`,
          ),
        ],
        parts: [
          {
            ask: t(
              '¿Cuánto vale $I(X;Y)$ cuando se envían 0 y 1 con igual frecuencia?',
              'What is $I(X;Y)$ when 0 and 1 are sent equally often?',
            ),
            answer: numeric(even, t('bits/uso', 'bits/use')),
            hint: t(
              r`Usa $I=H(Y)-H(Y|X)$; solo la entrada 1 tiene entropía de fila distinta de cero.`,
              r`Use $I=H(Y)-H(Y|X)$; only input 1 has nonzero row entropy.`,
            ),
            solution: [
              {
                say: t(
                  r`Un pulso llega con probabilidad $\frac12(1-p)=${n(0.5 * (1 - p), 4)}$:`,
                  r`A pulse arrives with probability $\frac12(1-p)=${n(0.5 * (1 - p), 4)}$:`,
                ),
                tex: r`I=F(${n(0.5 * (1 - p), 4)})-\tfrac12F(${n(p)})=${n(even, 4)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Cuál es la capacidad del canal?',
              'What is the channel capacity?',
            ),
            answer: numeric(c.capacity, t('bits/uso', 'bits/use')),
            hint: t(
              r`Expresa $I$ en función de $s=\Pr(Y=1)$ y maximiza.`,
              r`Express $I$ as a function of $s=\Pr(Y=1)$ and maximize.`,
            ),
            solution: [
              {
                say: t(
                  r`Con $s=q(1-p)$ y $k=F(p)/(1-p)=${n(F(p) / (1 - p), 4)}$, resulta $I=F(s)-ks$. Igualar la derivada a cero da $\log_2\frac{1-s}{s}=k$ y:`,
                  r`With $s=q(1-p)$ and $k=F(p)/(1-p)=${n(F(p) / (1 - p), 4)}$, $I=F(s)-ks$. Setting the derivative to zero gives $\log_2\frac{1-s}{s}=k$ and:`,
                ),
                tex: r`C=\log_2(1+2^{-k})=${n(c.capacity, 4)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Qué fracción de símbolos transmitidos debe ser pulsos para alcanzar la capacidad?',
              'What fraction of transmitted symbols should be pulses to reach capacity?',
            ),
            answer: numeric(c.noisyShare, '', 3),
            hint: t(
              r`Calcula $q=s/(1-p)$ usando el valor de $s$ del apartado anterior.`,
              r`Compute $q=s/(1-p)$ using $s$ from the previous part.`,
            ),
            solution: [
              {
                say: t(
                  'Despeja la probabilidad óptima de entrada $q$:',
                  'Solve for the optimal input probability $q$:',
                ),
                tex: r`s=\frac{1}{1+2^{k}}=${n(c.noisyShare * (1 - p), 4)},\qquad q=\frac{s}{1-p}=${n(c.noisyShare, 4)}`,
              },
            ],
          },
          {
            ask: t(
              r`Cuando $p\to 1$, ¿a qué tiende la fracción óptima de pulsos?`,
              r`As $p\to 1$, what does the optimal fraction of pulses approach?`,
            ),
            answer: {
              kind: 'choice',
              options: [
                {
                  text: r`$1/e\approx0.37$`,
                  right: true,
                  reply: t(
                    r`Cerca de $p=1$, $k\approx\log_2 e+\log_2\frac1{1-p}$, luego $2^k\approx\frac{e}{1-p}$ y $q\to\frac1e$.`,
                    r`Near $p=1$, $k\approx\log_2 e+\log_2\frac1{1-p}$, so $2^k\approx\frac{e}{1-p}$ and $q\to\frac1e$.`,
                  ),
                },
                {
                  text: t(
                    '0, porque los pulsos casi nunca llegan',
                    '0, because pulses almost never arrive',
                  ),
                  reply: t(
                    'No enviar pulsos fija la salida en 0 y transmite cero información. Cada pulso que sobrevive aporta muchos bits.',
                    'Sending no pulses fixes the output at 0 and conveys zero information. Each surviving pulse carries many bits.',
                  ),
                },
                {
                  text: t(
                    r`$\frac12$, como en un canal simétrico`,
                    r`$\frac12$, like a symmetric channel`,
                  ),
                  reply: t(
                    'El canal Z se vuelve más asimétrico a medida que $p$ se acerca a 1.',
                    'The Z-channel becomes more asymmetric as $p$ approaches 1.',
                  ),
                },
              ],
            },
            hint: t(
              r`Desarrolla $F(p)/(1-p)$ para $p$ próximo a 1.`,
              r`Expand $F(p)/(1-p)$ for $p$ close to 1.`,
            ),
            solution: [
              {
                say: t(
                  r`Sea $\epsilon=1-p$. Entonces $F(p)\approx\epsilon\log_2\frac{e}{\epsilon}$, de modo que $k\approx\log_2\frac e\epsilon$ y:`,
                  r`Let $\epsilon=1-p$. Then $F(p)\approx\epsilon\log_2\frac{e}{\epsilon}$, so $k\approx\log_2\frac e\epsilon$ and:`,
                ),
                tex: r`q=\frac{1}{\epsilon(1+2^k)}\to\frac{1}{\epsilon\cdot e/\epsilon}=\frac1e`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'four-phases',
    title: {
      es: 'Deslizamiento de cuatro fases',
      en: 'Four-phase slip channel',
    },
    summary: {
      es: 'Capacidad de un canal simétrico frente a restringirse a dos fases.',
      en: 'Capacity of a symmetric channel vs. restricting to two phases.',
    },
    lesson: '/channels',
    part: 1,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const p = choose([0.1, 0.2, 0.05, 0.15])
      const four = 2 - F(p) - p
      return {
        statement: [
          t(
            r`Un enlace QPSK emplea cuatro fases, de 0 a 3. Cada símbolo llega intacto con probabilidad ${n(1 - p)}, o se desliza a cualquiera de las dos fases adyacentes en el círculo con probabilidad ${n(p / 2, 4)} cada una.`,
            r`A QPSK link uses four phases, 0 to 3. Each symbol arrives intact with probability ${n(1 - p)}, or slips to either adjacent phase on the circle with probability ${n(p / 2, 4)} each.`,
          ),
        ],
        parts: [
          {
            ask: t(
              '¿Cuál es la capacidad usando las cuatro fases?',
              'What is the capacity using all four phases?',
            ),
            answer: numeric(four, t('bits/uso', 'bits/use')),
            hint: t(
              r`El canal es simétrico: $C=\log_2 4 - H(\text{fila})$. Aplica la propiedad de agrupamiento a una fila.`,
              r`The channel is symmetric: $C=\log_2 4 - H(\text{row})$. Apply the grouping property to one row.`,
            ),
            solution: [
              {
                say: t(
                  'Aplica la propiedad de agrupamiento a una fila (si se desliza o no, y luego en qué dirección):',
                  'Use the grouping property on a row (slipped or not, then which direction):',
                ),
                tex: r`H(${n(1 - p)},${n(p / 2, 4)},${n(p / 2, 4)})=F(${n(p)})+${n(p)}\cdot1=${n(F(p) + p, 4)}`,
              },
              {
                say: t(
                  r`Resta de $\log_2 4 = 2$ bits:`,
                  r`Subtract from $\log_2 4 = 2$ bits:`,
                ),
                tex: r`C=2-${n(F(p) + p, 4)}=${n(four, 4)}`,
              },
            ],
          },
          {
            ask: t(
              'Si restringes el transmisor a las fases opuestas 0 y 2, ¿cuál es la capacidad?',
              'If you restrict the transmitter to opposite phases 0 and 2, what is the capacity?',
            ),
            answer: numeric(1 - p, t('bits/uso', 'bits/use')),
            hint: t(
              r`Las fases 1 y 3 son igual de probables para ambas entradas. ¿Qué tipo de canal resulta?`,
              r`Phases 1 and 3 are equally likely under either input. What kind of channel is that?`,
            ),
            solution: [
              {
                say: t(
                  r`Recibir 1 o 3 aporta cero información sobre si se envió 0 o 2, actuando como un borrado con probabilidad $p$ (un BEC):`,
                  r`Receiving 1 or 3 gives zero information about whether 0 or 2 was sent, acting as an erasure with probability $p$ (a BEC):`,
                ),
                tex: r`C=1-p=${n(1 - p)}`,
              },
            ],
          },
          {
            ask: t(
              r`¿Para qué probabilidad de deslizamiento $p$ tienen ambos diseños la misma capacidad?`,
              r`At what slip probability $p$ do both designs have the same capacity?`,
            ),
            answer: numeric(0.5, '', 2),
            hint: t(
              'Resta las dos capacidades.',
              'Subtract the two capacities.',
            ),
            solution: [
              {
                say: t(
                  'La diferencia coincide con la capacidad de un BSC:',
                  'The difference equals the capacity of a BSC:',
                ),
                tex: r`\big(2-F(p)-p\big)-(1-p)=1-F(p)=0\iff p=\tfrac12`,
              },
              {
                say: t(
                  'Para cualquier otro $p$, usar las cuatro fases da una capacidad estrictamente mayor.',
                  'For every other $p$, using all four phases yields strictly higher capacity.',
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'spare-symbol',
    title: {
      es: 'Añadir un símbolo limpio a un BSC',
      en: 'Adding a clean symbol to a BSC',
    },
    summary: {
      es: 'Capacidad de canales conmutados con un tercer símbolo sin ruido.',
      en: 'Switched-channel capacity with a noiseless third symbol.',
    },
    lesson: '/channels',
    part: 1,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const p = choose([0.11, 0.2, 0.05, 0.3])
      const c1 = bscCapacity(p)
      const c = Math.log2(2 ** c1 + 1)
      return {
        statement: [
          t(
            r`Un transmisor puede enviar $+1$ o $-1$, que se intercambian entre sí con probabilidad $p=${n(p)}$, o permanecer en silencio. El receptor reconoce siempre el silencio sin error.`,
            r`A transmitter can send +1 or −1, which flip into each other with probability $p=${n(p)}$, or stay silent. The receiver always recognizes silence without error.`,
          ),
        ],
        parts: [
          {
            ask: t(
              r`¿Cuál es la capacidad sin usar el silencio?`,
              r`What is the capacity without using silence?`,
            ),
            answer: numeric(c1, t('bits/uso', 'bits/use')),
            hint: t(
              'Sin el silencio, el canal es un BSC estándar.',
              'Without silence, the channel is a standard BSC.',
            ),
            solution: [
              {
                say: t('Capacidad del BSC:', 'BSC capacity:'),
                tex: r`C_1=1-F(${n(p)})=${n(c1, 4)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Cuál es la capacidad incluyendo el silencio?',
              'What is the capacity with silence included?',
            ),
            answer: numeric(c, t('bits/uso', 'bits/use')),
            hint: t(
              r`Trátalo como una conmutación entre el BSC ($C_1$) y un canal de un símbolo ($C_2=0$), o maximiza $F(a)+a\,C_1$.`,
              r`Treat this as switching between the BSC ($C_1$) and a 1-symbol channel ($C_2=0$), or maximize $F(a)+a\,C_1$.`,
            ),
            solution: [
              {
                say: t(
                  r`Enviar $\pm 1$ con probabilidad $a$ da $I=F(a)+a\,C_1$. Maximizar respecto a $a$ da la fórmula de canales conmutados:`,
                  r`Sending $\pm 1$ with probability $a$ gives $I=F(a)+a\,C_1$. Maximizing over $a$ gives the switched-channel formula:`,
                ),
                tex: r`C=\log_2\!\big(2^{C_1}+2^{0}\big)=\log_2(${n(2 ** c1, 4)}+1)=${n(c, 4)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Qué fracción del tiempo debe permanecer en silencio el transmisor?',
              'What fraction of the time should the transmitter stay silent?',
            ),
            answer: numeric(1 / (2 ** c1 + 1), '', 3),
            hint: t(
              r`Evalúa $1-a$ a partir del óptimo de canales conmutados.`,
              r`Evaluate $1-a$ from the switched-channel optimum.`,
            ),
            solution: [
              {
                say: t(
                  'La probabilidad óptima de silencio es:',
                  'The optimal probability of silence is:',
                ),
                tex: r`1-a=\frac{1}{2^{C_1}+1}=${n(1 / (2 ** c1 + 1), 4)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'relay-chain',
    title: {
      es: 'Relés en cascada',
      en: 'Cascaded relays',
    },
    summary: {
      es: 'Reenvío directo de bits frente a decodificar y reenviar en varios saltos.',
      en: 'Forwarding raw bits vs. decode-and-forward across hops.',
    },
    lesson: '/channels',
    part: 1,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const p = choose([0.05, 0.02, 0.1, 0.03])
      const hops = choose([3, 4, 5])
      const flip = cascadeFlip(p, hops)
      return {
        statement: [
          t(
            r`Un bit atraviesa ${String(hops)} saltos de radio independientes, cada uno de los cuales lo invierte con probabilidad ${n(p)}.`,
            r`A bit crosses ${String(hops)} independent radio hops, each flipping it with probability ${n(p)}.`,
          ),
        ],
        parts: [
          {
            ask: t(
              'Si cada relé reenvía sin más el bit recibido, ¿cuál es la probabilidad de inversión extremo a extremo?',
              'If every relay simply forwards its received bit, what is the end-to-end flip probability?',
            ),
            answer: numeric(flip, '', 4),
            hint: t(
              r`El factor $1-2p$ se multiplica en cada salto.`,
              r`The factor $1-2p$ multiplies across hops.`,
            ),
            solution: [
              {
                say: t(
                  'Un número impar de inversiones produce un error extremo a extremo:',
                  'An odd number of flips causes an end-to-end error:',
                ),
                tex: t(
                  r`p_{\text{total}}=\tfrac12\big(1-(1-2p)^{${String(hops)}}\big)=\tfrac12\big(1-${n(1 - 2 * p)}^{${String(hops)}}\big)=${n(flip, 4)}`,
                  r`p_{\text{end}}=\tfrac12\big(1-(1-2p)^{${String(hops)}}\big)=\tfrac12\big(1-${n(1 - 2 * p)}^{${String(hops)}}\big)=${n(flip, 4)}`,
                ),
              },
            ],
          },
          {
            ask: t(
              '¿Cuál es la capacidad de esa cadena de reenvío directo?',
              'What is the capacity of that raw-forwarding chain?',
            ),
            answer: numeric(bscCapacity(flip), t('bits/uso', 'bits/use')),
            hint: t(
              'Una cascada de BSC equivale a un BSC con probabilidad de error $p_{\\text{total}}$.',
              'A cascade of BSCs is an equivalent BSC with flip probability $p_{\\text{end}}$.',
            ),
            solution: [
              {
                say: t(
                  'Sustituye $p_{\\text{total}}$ en la fórmula de capacidad del BSC:',
                  'Plug $p_{\\text{end}}$ into the BSC capacity formula:',
                ),
                tex: r`C=1-F(${n(flip, 4)})=${n(bscCapacity(flip), 4)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Cuál es la capacidad si cada relé decodifica y recodifica palabras código largas?',
              'What is the capacity if every relay decodes and re-encodes long codewords?',
            ),
            answer: numeric(bscCapacity(p), t('bits/uso', 'bits/use')),
            hint: t(
              'Para un número fijo de saltos, los códigos largos mantienen el error extremo a extremo arbitrariamente pequeño por debajo de la capacidad de un salto.',
              'For a fixed number of hops, long codes keep end-to-end error arbitrarily small below single-hop capacity.',
            ),
            solution: [
              {
                say: t(
                  'A cualquier tasa por debajo de la capacidad de un salto, cada relé recupera el mensaje con fiabilidad:',
                  'At any rate below single-hop capacity, every relay recovers the message reliably:',
                ),
                tex: r`C=1-F(${n(p)})=${n(bscCapacity(p), 4)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'camera-link',
    title: {
      es: 'Enlace de cámara de dron',
      en: 'Drone camera link',
    },
    summary: {
      es: 'Teorema de codificación de canal y cota de Fano en un balance de enlace.',
      en: 'Applying the channel coding theorem and Fano bound to a link budget.',
    },
    lesson: '/coding-theorem',
    part: 1,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const p = choose([0.05, 0.08, 0.1, 0.03])
      const rate = choose([900, 850, 950])
      const uses = 1000
      const c = bscCapacity(p)
      const share = rate / uses
      const floor = bisect((b) => share * (1 - F(b)) - c, 1e-6, 0.5)
      return {
        statement: [
          t(
            r`La radio de un dron transmite 1000 símbolos binarios por milisegundo sobre un BSC con probabilidad de error $p=${n(p)}$. Un flujo de cámara comprimido genera ${String(rate)} kbit/s de bits uniformes e independientes.`,
            r`A drone radio transmits 1000 binary symbols per millisecond over a BSC with flip probability $p=${n(p)}$. A compressed camera stream produces ${String(rate)} kbit/s of uniform, independent bits.`,
          ),
        ],
        parts: [
          {
            ask: t(
              '¿Cuál es la capacidad de la radio en kbit/s?',
              'What is the radio capacity in kbit/s?',
            ),
            answer: numeric(1000 * c, 'kbit/s', 0),
            hint: t(
              '1000 símbolos/ms equivalen a 1000 ksím/s.',
              '1000 symbols/ms equals 1000 ksym/s.',
            ),
            solution: [
              {
                say: t(
                  'Multiplica la capacidad por uso por la tasa de símbolos:',
                  'Multiply capacity per use by symbol rate:',
                ),
                tex: r`C=(1-F(${n(p)}))\cdot1000=${n(1000 * c, 0)}\ \text{kbit/s}`,
              },
            ],
          },
          {
            ask: t(
              '¿Puede un código suficientemente potente entregar el flujo con fiabilidad (error arbitrariamente pequeño)?',
              'Can a strong enough code deliver the stream reliably (with arbitrarily small error)?',
            ),
            answer: {
              kind: 'choice',
              options: [
                {
                  text: t('No, para ningún código', 'No, for any code'),
                  right: true,
                  reply: t(
                    r`Como $R > C$, el recíproco garantiza que la probabilidad de error queda acotada por encima de cero para cualquier código y longitud de bloque.`,
                    r`Since $R > C$, the converse guarantees that error probability stays bounded away from zero for every code and block length.`,
                  ),
                },
                {
                  text: t(
                    'Sí, con un código de bloque lo bastante largo',
                    'Yes, with a long enough block code',
                  ),
                  reply: t(
                    'Los bloques más largos llevan el error a cero solo cuando $R < C$. Por encima de la capacidad llevan el error de paquete hacia 1.',
                    'Longer blocks drive error to zero only when $R < C$. Above capacity they drive packet error toward 1.',
                  ),
                },
                {
                  text: t(
                    'Sí, si se añade realimentación',
                    'Yes, if feedback is added',
                  ),
                  reply: t(
                    'La realimentación no aumenta la capacidad de un canal sin memoria.',
                    'Feedback does not increase the capacity of a memoryless channel.',
                  ),
                },
              ],
            },
            hint: t(
              'Compara la tasa binaria de la fuente $R$ con la capacidad de la radio $C$.',
              'Compare the source bit rate $R$ with the radio capacity $C$.',
            ),
            solution: [
              {
                say: t(
                  r`Como $R=${String(rate)}$ kbit/s supera $C=${n(1000 * c, 0)}$ kbit/s, la transmisión fiable es imposible.`,
                  r`Because $R=${String(rate)}$ kbit/s exceeds $C=${n(1000 * c, 0)}$ kbit/s, reliable transmission is impossible.`,
                ),
              },
            ],
          },
          {
            ask: t(
              'Si se transmite igualmente, ¿cuál es la menor tasa de error de bit teóricamente posible?',
              'If transmitted anyway, what is the lowest theoretically possible bit error rate?',
            ),
            answer: numeric(floor, '', 4),
            hint: t(
              r`Resuelve $R\,(1-F(P_b))=C$ para $P_b$ numéricamente o con la gráfica de Fano de la lección 4.`,
              r`Solve $R\,(1-F(P_b))=C$ for $P_b$ numerically or using the Fano plot in lesson 4.`,
            ),
            solution: [
              {
                say: t(
                  'Aplica la cota de Fano por bit:',
                  'Apply the per-bit Fano bound:',
                ),
                tex: r`1-F(P_b)=\frac{C}{R}=${n(c / share, 4)}\;\Rightarrow\;F(P_b)=${n(1 - c / share, 4)}`,
              },
              {
                say: t(
                  'Invierte la función de entropía binaria:',
                  'Invert the binary entropy function:',
                ),
                tex: r`P_b\approx${n(floor, 4)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Qué umbral asintótico de tasa de símbolos (en miles de símbolos/s) hace falta para una transmisión fiable?',
              'What asymptotic symbol-rate threshold (in thousand symbols/s) is required for reliable transmission?',
            ),
            answer: numeric(rate / c, t('ksím/s', 'ksym/s'), 0),
            hint: t(
              r`Iguala la tasa binaria requerida a la capacidad del canal en kbit/s.`,
              r`Set the required bit rate equal to the channel capacity in kbit/s.`,
            ),
            solution: [
              {
                say: t(
                  'Divide la tasa binaria entre la capacidad por símbolo:',
                  'Divide the bit rate by capacity per symbol:',
                ),
                tex: r`\frac{${String(rate)}}{${n(c, 4)}}=${n(rate / c, 0)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'probe-downlink',
    title: {
      es: 'Enlace descendente de satélite',
      en: 'Small satellite downlink',
    },
    summary: {
      es: 'Capacidad AWGN, duplicar el ancho de banda, límite de banda ancha y $E_b/N_0$.',
      en: 'AWGN capacity, doubling bandwidth, wideband limit, and $E_b/N_0$.',
    },
    lesson: '/gaussian',
    part: 1,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const power = choose([2, 4, 1, 3])
      const b = choose([1, 2, 0.5])
      const snr = power / b
      const c = awgnBandwidth(power, b)
      const wide = awgnBandwidth(power, 2 * b)
      const limit = widebandLimit(power)
      const ebn0 = minEbN0(c / b)
      return {
        statement: [
          t(
            r`Una señal de satélite llega con $P/N_0=${n(power)}$ MHz en una banda pasante de $B=${n(b)}$ MHz con ruido blanco gaussiano.`,
            r`A satellite signal arrives with $P/N_0=${n(power)}$ MHz over a passband of $B=${n(b)}$ MHz in white Gaussian noise.`,
          ),
        ],
        parts: [
          {
            ask: t('¿Cuál es la capacidad?', 'What is the capacity?'),
            answer: numeric(c, 'Mbit/s'),
            hint: t(
              r`Usa $C=B\log_2(1+\frac{P}{N_0B})$.`,
              r`Use $C=B\log_2(1+\frac{P}{N_0B})$.`,
            ),
            solution: [
              {
                say: t(
                  r`La SNR es $P/(N_0B)=${n(snr)}$:`,
                  r`The SNR is $P/(N_0B)=${n(snr)}$:`,
                ),
                tex: r`C=${n(b)}\log_2(1+${n(snr)})=${n(c)}\ \text{Mbit/s}`,
              },
            ],
          },
          {
            ask: t(
              'Si se duplica el ancho de banda manteniendo fija $P/N_0$, ¿cuál es la nueva capacidad?',
              'If bandwidth doubles while $P/N_0$ stays fixed, what is the new capacity?',
            ),
            answer: numeric(wide, 'Mbit/s'),
            hint: t(
              'Duplicar $B$ también duplica la potencia total de ruido $N_0 B$, reduciendo la SNR a la mitad.',
              'Doubling $B$ also doubles total noise power $N_0 B$, halving SNR.',
            ),
            solution: [
              {
                say: t(
                  r`La SNR se reduce a la mitad, hasta ${n(snr / 2)}:`,
                  r`The SNR halves to ${n(snr / 2)}:`,
                ),
                tex: r`C=${n(2 * b)}\log_2(1+${n(snr / 2)})=${n(wide)}\ \text{Mbit/s}`,
              },
            ],
          },
          {
            ask: t(
              '¿Cuál es la capacidad en el límite de ancho de banda infinito?',
              'What is the capacity in the limit of infinite bandwidth?',
            ),
            answer: numeric(limit, 'Mbit/s'),
            hint: t(
              r`Toma $B\to\infty$ usando $\ln(1+x)\approx x$.`,
              r`Take $B\to\infty$ using $\ln(1+x)\approx x$.`,
            ),
            solution: [
              {
                say: t(
                  'Evalúa el límite de banda ancha:',
                  'Evaluate the wideband limit:',
                ),
                tex: r`\frac{P}{N_0\ln2}=\frac{${n(power)}}{\ln2}=${n(limit)}\ \text{Mbit/s}`,
              },
            ],
          },
          {
            ask: t(
              r`Operando a capacidad en la banda original, ¿cuánto vale $E_b/N_0$ en dB?`,
              r`Operating at capacity in the original band, what is $E_b/N_0$ in dB?`,
            ),
            answer: numeric(toDb(ebn0), 'dB', 2),
            hint: t(
              r`Usa $\frac{E_b}{N_0}=\frac{P/N_0}{R}$.`,
              r`Use $\frac{E_b}{N_0}=\frac{P/N_0}{R}$.`,
            ),
            solution: [
              {
                say: t(
                  'Divide $P/N_0$ entre la tasa binaria $C$:',
                  'Divide $P/N_0$ by the bit rate $C$:',
                ),
                tex: r`\EbN=\frac{${n(power)}}{${n(c)}}=${n(ebn0)}=${n(toDb(ebn0), 2)}\ \text{dB}`,
              },
              {
                say: t(
                  r`Como exige la teoría, queda por encima del límite de Shannon de -1.59 dB.`,
                  r`As required by theory, this lies above the −1.59 dB Shannon limit.`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'sign-only',
    title: {
      es: 'Receptor BPSK de decisión dura',
      en: 'Hard-decision BPSK receiver',
    },
    summary: {
      es: 'Pérdida de capacidad al conservar solo el signo de cada muestra.',
      en: 'Quantifying the capacity loss of keeping only the sign of each sample.',
    },
    lesson: '/gaussian',
    part: 1,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const amplitude = choose([1, 1.5, 2, 1.2])
      const snr = amplitude ** 2
      const p = Q(amplitude)
      const hard = bpskHard(snr)
      const full = 0.5 * Math.log2(1 + snr)
      return {
        statement: [
          t(
            r`Un receptor muestrea una señal BPSK real $\pm A$ en ruido gaussiano con desviación típica $\sigma=A/${n(amplitude)}$ y conserva solo el signo de cada muestra. Usa $Q(${n(amplitude)})=${n(p, 4)}$.`,
            r`A receiver samples a real BPSK signal $\pm A$ in Gaussian noise with standard deviation $\sigma=A/${n(amplitude)}$ and keeps only the sign of each sample. Use $Q(${n(amplitude)})=${n(p, 4)}$.`,
          ),
        ],
        parts: [
          {
            ask: t(
              '¿Cuál es la probabilidad de que una decisión de signo sea errónea?',
              'What is the probability that a sign decision is wrong?',
            ),
            answer: numeric(p, '', 4),
            hint: t(
              r`Hay error cuando el ruido supera $A$ en sentido contrario.`,
              r`An error occurs when the noise exceeds $A$ in the opposite direction.`,
            ),
            solution: [
              {
                say: t(
                  'Evalúa la probabilidad de cola gaussiana:',
                  'Evaluate the Gaussian tail probability:',
                ),
                tex: r`p=Q(A/\sigma)=Q(${n(amplitude)})=${n(p, 4)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Cuál es la capacidad tras la decisión dura de signo?',
              'What is the capacity after the hard sign decision?',
            ),
            answer: numeric(hard, t('bits/uso', 'bits/use')),
            hint: t(
              'Desde el bit transmitido hasta el signo detectado, el canal es un BSC.',
              'From transmitted bit to detected sign, the channel is a BSC.',
            ),
            solution: [
              {
                say: t(
                  'Calcula la capacidad del BSC:',
                  'Compute the BSC capacity:',
                ),
                tex: r`C=1-F(${n(p, 4)})=${n(hard, 4)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Cuál es la capacidad sin restricciones del canal AWGN real subyacente con la misma potencia?',
              'What is the unrestricted capacity of the underlying real AWGN channel at the same power?',
            ),
            answer: numeric(full, t('bits/uso', 'bits/use')),
            hint: t(
              r`Usa la fórmula de capacidad del canal AWGN real con el factor $\frac12$.`,
              r`Use the real AWGN capacity formula with factor $\frac12$.`,
            ),
            solution: [
              {
                say: t(
                  r`Con $\SNR=${n(amplitude)}^2=${n(snr)}$:`,
                  r`With $\SNR=${n(amplitude)}^2=${n(snr)}$:`,
                ),
                tex: r`C=\tfrac12\log_2(1+${n(snr)})=${n(full, 4)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Qué dos efectos explican la brecha entre esas dos capacidades?',
              'What two effects explain the gap between those two capacities?',
            ),
            answer: {
              kind: 'choice',
              options: [
                {
                  text: t(
                    'La restricción de entrada binaria y la cuantificación de decisión dura en el receptor.',
                    'Binary input constraint and hard-decision quantization at the receiver.',
                  ),
                  right: true,
                  reply: t(
                    'BPSK con entrada blanda quedaría entre ambos valores: recupera la pérdida de cuantificación, pero sigue por debajo de la capacidad con entrada gaussiana.',
                    'Soft-input BPSK would sit between the two numbers, recovering the quantization loss but still below Gaussian input capacity.',
                  ),
                },
                {
                  text: t(
                    'Ruido no gaussiano y longitud de bloque finita.',
                    'Non-Gaussian noise and finite block length.',
                  ),
                  reply: t(
                    'El ruido es gaussiano por definición, y la capacidad ya permite códigos arbitrariamente largos.',
                    'The noise is Gaussian by definition, and capacity already allows arbitrarily long codes.',
                  ),
                },
              ],
            },
            hint: t(
              'Piensa qué se restringe en el transmisor y qué se descarta en el receptor.',
              'Consider what is restricted at the transmitter and what is discarded at the receiver.',
            ),
            solution: [
              {
                say: t(
                  r`La capacidad gaussiana exige una entrada gaussiana y, por la desigualdad de procesamiento de datos, $I(X;\text{signo}(Y))\le I(X;Y)$.`,
                  r`Gaussian capacity requires a Gaussian input, and by data processing $I(X;\text{sign}(Y))\le I(X;Y)$.`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'sensor-energy',
    title: {
      es: 'Energía mínima de un sensor',
      en: 'Minimum energy for a sensor burst',
    },
    summary: {
      es: 'Traducir el límite de Shannon de -1.59 dB a julios.',
      en: 'Converting the −1.59 dB Shannon limit into joules.',
    },
    lesson: '/gaussian',
    part: 1,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const kbit = choose([10, 1, 100, 50])
      const loss = choose([130, 140, 120])
      const n0 = 4e-21
      const perBit = n0 * Math.LN2 * fromDb(loss)
      const total = perBit * kbit * 1000
      const eta = choose([2, 1, 4])
      const penalty = toDb(minEbN0(eta) / Math.LN2)
      return {
        statement: [
          t(
            r`Un sensor enterrado debe transmitir ${String(kbit)} kbit por un enlace con ${String(loss)} dB de pérdidas de propagación y densidad espectral de ruido en el receptor $N_0=4\cdot10^{-21}$ W/Hz.`,
            r`A buried sensor must transmit ${String(kbit)} kbit over a link with ${String(loss)} dB path loss and receiver noise density $N_0=4\cdot10^{-21}$ W/Hz.`,
          ),
        ],
        parts: [
          {
            ask: t(
              '¿Cuál es la energía mínima transmitida por bit?',
              'What is the minimum transmit energy per bit?',
            ),
            answer: numeric(perBit * 1e9, 'nJ', perBit * 1e9 < 0.1 ? 4 : 2),
            hint: t(
              r`En el receptor, $E_b\ge N_0\ln 2$; escala hacia arriba con las pérdidas de propagación.`,
              r`At the receiver, $E_b\ge N_0\ln 2$; scale up by the path loss.`,
            ),
            solution: [
              {
                say: t(
                  'Escala la energía mínima recibida de vuelta al transmisor:',
                  'Scale the minimum received energy back to the transmitter:',
                ),
                tex: r`E_b=N_0\ln2\cdot10^{${String(loss / 10)}}=4\cdot10^{-21}\ln2\cdot10^{${String(loss / 10)}}=${n(perBit * 1e9, 4)}\ \text{nJ}`,
              },
            ],
          },
          {
            ask: t(
              '¿Cuál es la energía total mínima para toda la ráfaga?',
              'What is the minimum total energy for the entire burst?',
            ),
            answer: numeric(total * 1e6, 'µJ', total * 1e6 < 1 ? 4 : 1),
            hint: t(
              'Multiplica la energía por bit por el total de bits (cuidado con nJ frente a µJ).',
              'Multiply energy per bit by total bits (watch nJ vs. µJ).',
            ),
            solution: [
              {
                say: t(
                  'Multiplica por el tamaño de la ráfaga:',
                  'Multiply by the burst size:',
                ),
                tex: r`${String(kbit)}\cdot10^3\cdot${n(perBit * 1e9, 4)}\ \text{nJ}=${n(total * 1e6, 4)}\ \mu\text{J}`,
              },
            ],
          },
          {
            ask: t(
              r`Ese límite supone ancho de banda infinito. ¿Cuántos dB extra hacen falta con eficiencia espectral $\eta=${String(eta)}$ b/s/Hz?`,
              r`That limit assumes infinite bandwidth. How many extra dB are needed at spectral efficiency $\eta=${String(eta)}$ b/s/Hz?`,
            ),
            answer: numeric(penalty, 'dB', 2),
            hint: t(
              r`Calcula la relación en dB entre $\frac{2^\eta-1}{\eta}$ y $\ln 2$.`,
              r`Take the dB ratio of $\frac{2^\eta-1}{\eta}$ to $\ln 2$.`,
            ),
            solution: [
              {
                say: t(
                  r`Compara la $E_b/N_0$ necesaria para $\eta$ con $\ln 2$:`,
                  r`Compare the required $E_b/N_0$ at $\eta$ against $\ln 2$:`,
                ),
                tex: r`10\log_{10}\frac{(2^{${String(eta)}}-1)/${String(eta)}}{\ln2}=${n(penalty, 2)}\ \text{dB}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'three-bands',
    title: {
      es: 'Llenado de agua en tres subbandas',
      en: 'Water-filling over three subbands',
    },
    summary: {
      es: 'Nivel de agua, potencias, tasa y umbral de activación.',
      en: 'Finding the water level, powers, rate, and activation threshold.',
    },
    lesson: '/parallel',
    part: 1,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const floors = choose([
        [1, 2, 5],
        [1, 3, 4],
        [0.5, 1, 4],
        [2, 3, 8],
      ])
      const [f1 = 1, f2 = 2, f3 = 5] = floors
      const open3 = 2 * f3 - f1 - f2
      const power = choose([3, 4, 2.5])
      const gains = floors.map((f) => 1 / f)
      const w = waterfill(gains, power)
      const uniform = uniformRate(gains, power)
      const list = floors.slice(0, w.active).map((f) => n(f))
      return {
        statement: [
          t(
            r`Tres canales complejos independientes tienen relaciones ruido-ganancia $1/g_i=${floors.map((f) => n(f)).join(r`,\;`)}$. El transmisor dispone de potencia total $P=${n(power)}$ y conoce las tres ganancias.`,
            r`Three independent complex channels have noise-to-gain ratios $1/g_i=${floors.map((f) => n(f)).join(r`,\;`)}$. The transmitter has total power $P=${n(power)}$ and knows all three gains.`,
          ),
        ],
        parts: [
          {
            ask: t(
              r`¿Cuál es el nivel de agua $\nu$?`,
              r`What is the water level $\nu$?`,
            ),
            answer: numeric(w.level, ''),
            hint: t(
              r`Empieza suponiendo activos los tres canales; descarta el suelo más alto si $\nu$ cae por debajo de él.`,
              r`Start assuming all three channels are active; drop the highest floor if $\nu$ falls below it.`,
            ),
            solution: [
              {
                say: t(
                  r`Probar con los tres da $\nu=\frac{${n(power)}+${n(f1 + f2 + f3)}}{3}=${n((power + f1 + f2 + f3) / 3)}$, frente al suelo más alto ${n(f3)}.${w.active < 3 ? ' Como $\\nu$ queda en ese suelo o por debajo, el canal 3 recibe potencia cero y se descarta.' : ''}`,
                  r`Trying all three gives $\nu=\frac{${n(power)}+${n(f1 + f2 + f3)}}{3}=${n((power + f1 + f2 + f3) / 3)}$, compared against the highest floor ${n(f3)}.${w.active < 3 ? ' Since $\\nu$ is at or below that floor, channel 3 gets zero power and is dropped.' : ''}`,
                ),
              },
              {
                say: t(
                  r`Con ${String(w.active)} canales activos:`,
                  r`With ${String(w.active)} active channels:`,
                ),
                tex: r`\nu=\frac{${n(power)}+${list.join('+')}}{${String(w.active)}}=${n(w.level)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Cuánta potencia se asigna al canal más fuerte?',
              'How much power is allocated to the strongest channel?',
            ),
            answer: numeric(w.powers[0] ?? 0, ''),
            hint: t(
              r`Calcula $P_1 = \nu - 1/g_1$.`,
              r`Compute $P_1 = \nu - 1/g_1$.`,
            ),
            solution: [
              {
                say: t(
                  'Resta cada suelo al nivel de agua (recortando en cero):',
                  'Subtract each floor from the water level (clipping at zero):',
                ),
                tex: r`P_1,P_2,P_3=${w.powers.map((x) => n(x)).join(r`,\;`)}`,
              },
            ],
          },
          {
            ask: t(
              '¿Cuál es la capacidad total?',
              'What is the total capacity?',
            ),
            answer: numeric(w.total, t('bits/uso', 'bits/use')),
            hint: t(
              r`En cada canal activo, $1+g_iP_i=g_i\nu=\nu/(1/g_i)$.`,
              r`On each active channel, $1+g_iP_i=g_i\nu=\nu/(1/g_i)$.`,
            ),
            solution: [
              {
                say: t(
                  'Suma las tasas de los canales activos:',
                  'Sum the rates of the active channels:',
                ),
                tex: r`C=${floors
                  .slice(0, w.active)
                  .map((f) => r`\log_2\tfrac{${n(w.level)}}{${n(f)}}`)
                  .join('+')}=${n(w.total)}`,
              },
              {
                say: t(
                  r`A modo de comparación, repartir la potencia por igual entre los tres da ${n(uniform)} bits/uso.`,
                  r`For comparison, equal power across all three yields ${n(uniform)} bits/use.`,
                ),
              },
            ],
          },
          {
            ask: t(
              '¿Por encima de qué potencia total $P$ se activa el tercer canal?',
              'Above what total power $P$ does the third channel become active?',
            ),
            answer: numeric(open3, ''),
            hint: t(
              'Iguala el nivel de agua al tercer suelo.',
              'Set the water level equal to the third floor.',
            ),
            solution: [
              {
                say: t(
                  r`Cuando $\nu=${n(f3)}$, los dos primeros canales absorben:`,
                  r`When $\nu=${n(f3)}$, the first two channels hold:`,
                ),
                tex: r`P=(${n(f3)}-${n(f1)})+(${n(f3)}-${n(f2)})=${n(open3)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'coupled-antennas',
    title: {
      es: 'Canal MIMO 2×2 acoplado',
      en: 'Coupled 2×2 MIMO channel',
    },
    summary: {
      es: 'Valores singulares, llenado de agua y capacidad con y sin CSIT.',
      en: 'Singular values, water-filling, and CSIT vs. no-CSIT capacity.',
    },
    lesson: '/parallel',
    part: 1,
    build: (choose, locale: Locale = 'es') => {
      const t = translator(locale)
      const c = choose([0.5, 0.25, 0.6, 0.4])
      const power = choose([4, 6, 10])
      const { s } = svd2([
        [1, c],
        [c, 1],
      ])
      const gains = [s[0] ** 2, s[1] ** 2]
      const w = waterfill(gains, power)
      const threshold = 1 / s[1] ** 2 - 1 / s[0] ** 2
      const blind = uniformRate(gains, power)
      return {
        statement: [
          t(
            r`Un enlace MIMO $2\times 2$ tiene matriz de canal`,
            r`A $2\times 2$ MIMO link has channel matrix`,
          ),
          t(
            r`$\mathbf H=\begin{bmatrix}1&${n(c)}\\${n(c)}&1\end{bmatrix}$, ruido $N_0=1$ y potencia total transmitida $P=${n(power)}$. Ambos extremos conocen $\mathbf H$.`,
            r`$\mathbf H=\begin{bmatrix}1&${n(c)}\\${n(c)}&1\end{bmatrix}$, noise $N_0=1$, and total transmit power $P=${n(power)}$. Both ends know $\mathbf H$.`,
          ),
        ],
        parts: [
          {
            ask: t(
              r`¿Cuál es el mayor valor singular $\sigma_1$?`,
              r`What is the largest singular value $\sigma_1$?`,
            ),
            answer: numeric(s[0], ''),
            hint: t(
              r`Prueba los autovectores simétricos $\frac{1}{\sqrt2}(1,1)$ y $\frac1{\sqrt2}(1,-1)$.`,
              r`Test the symmetric eigenvectors $\frac{1}{\sqrt2}(1,1)$ and $\frac1{\sqrt2}(1,-1)$.`,
            ),
            solution: [
              {
                say: t(
                  'Como $\\mathbf H$ es simétrica, esas direcciones ortogonales escalan por $1\\pm c$:',
                  'Because $\\mathbf H$ is symmetric, those orthogonal directions scale by $1\\pm c$:',
                ),
                tex: r`\sigma_1=1+${n(c)}=${n(s[0])},\qquad\sigma_2=1-${n(c)}=${n(s[1])}`,
              },
              {
                say: t(
                  'Comprueba el cuadrado de la norma de Frobenius:',
                  'Check the squared Frobenius norm:',
                ),
                tex: r`\sigma_1^2+\sigma_2^2=${n(s[0] ** 2 + s[1] ** 2, 4)}=2(1+${n(c * c, 4)})`,
              },
            ],
          },
          {
            ask: t(
              '¿Por encima de qué potencia total $P$ se activa el segundo flujo?',
              'Above what total power $P$ does the second stream become active?',
            ),
            answer: numeric(threshold, ''),
            hint: t(
              r`El llenado de agua activa el flujo 2 en cuanto $\nu > 1/\sigma_2^2$.`,
              r`Water-filling activates stream 2 once $\nu > 1/\sigma_2^2$.`,
            ),
            solution: [
              {
                say: t(
                  r`Los dos suelos son $1/\sigma_1^2=${n(1 / s[0] ** 2)}$ y $1/\sigma_2^2=${n(1 / s[1] ** 2)}$, así que el flujo 2 se abre por encima de:`,
                  r`The two floors are $1/\sigma_1^2=${n(1 / s[0] ** 2)}$ and $1/\sigma_2^2=${n(1 / s[1] ** 2)}$, so stream 2 opens above:`,
                ),
                tex: r`P>\frac1{\sigma_2^2}-\frac1{\sigma_1^2}=${n(threshold)}`,
              },
            ],
          },
          {
            ask: t(
              r`¿Cuál es la capacidad MIMO para $P=${n(power)}$?`,
              r`What is the MIMO capacity at $P=${n(power)}$?`,
            ),
            answer: numeric(w.total, t('bits/uso', 'bits/use')),
            hint:
              w.active === 2
                ? t(
                    'Ambos flujos reciben potencia.',
                    'Both streams receive power.',
                  )
                : t(
                    'Solo el flujo más fuerte recibe potencia.',
                    'Only the stronger stream receives power.',
                  ),
            solution: [
              w.active === 2
                ? {
                    say: t(
                      r`El nivel de agua es $\nu=\frac12(${n(power)}+${n(1 / s[0] ** 2)}+${n(1 / s[1] ** 2)})=${n(w.level)}$, lo que da potencias ${n(w.powers[0] ?? 0)} y ${n(w.powers[1] ?? 0)}:`,
                      r`The water level is $\nu=\frac12(${n(power)}+${n(1 / s[0] ** 2)}+${n(1 / s[1] ** 2)})=${n(w.level)}$, giving powers ${n(w.powers[0] ?? 0)} and ${n(w.powers[1] ?? 0)}:`,
                    ),
                    tex: r`C=\log_2(\sigma_1^2\nu)+\log_2(\sigma_2^2\nu)=${n(w.rates[0] ?? 0)}+${n(w.rates[1] ?? 0)}=${n(w.total)}`,
                  }
                : {
                    say: t(
                      'Toda la potencia va al primer modo singular:',
                      'All power goes to the first singular mode:',
                    ),
                    tex: r`C=\log_2(1+${n(gains[0] ?? 0)}\cdot${n(power)})=${n(w.total)}`,
                  },
            ],
          },
          {
            ask: t(
              r`Con la misma potencia $P$, ¿qué tasa se logra si solo el receptor conoce $\mathbf H$?`,
              r`At the same power $P$, what rate is achieved if only the receiver knows $\mathbf H$?`,
            ),
            answer: numeric(blind, t('bits/uso', 'bits/use')),
            hint: t(
              'Sin CSIT, transmite igual potencia $P/2$ por cada antena.',
              'Without CSIT, transmit equal power $P/2$ on each antenna.',
            ),
            solution: [
              {
                say: t(
                  r`Cada modo singular recibe potencia $P/2=${n(power / 2)}$:`,
                  r`Each singular mode receives power $P/2=${n(power / 2)}$:`,
                ),
                tex: r`\log_2(1+${n(gains[0] ?? 0, 4)}\cdot${n(power / 2)})+\log_2(1+${n(gains[1] ?? 0, 4)}\cdot${n(power / 2)})=${n(blind)}`,
              },
            ],
          },
        ],
      }
    },
  },
]
