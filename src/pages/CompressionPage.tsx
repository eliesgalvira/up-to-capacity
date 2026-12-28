import { Ask, Derivation, Result, Slip } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import {
  BlockCodingFigure,
  KraftFigure,
  SphereHardeningFigure,
  TypicalSetFigure,
} from '@/figures/compression.tsx'

const r = String.raw

export function CompressionPage() {
  return (
    <Lesson
      lead="Assigning short codewords to common symbols and long codewords to rare ones reduces the average bit rate. Entropy is the exact lossless limit."
      sections={[
        {
          id: 'prefix',
          title: 'Prefix codes and the Kraft budget',
          body: (
            <>
              <P>{r`To decode a stream immediately as each codeword ends, no codeword may be a prefix of another. Such a code is **prefix-free**. Picking $0$ (length 1) excludes every longer string starting with $0$, removing half of the binary tree; in general, a codeword of length $\ell$ excludes a fraction $2^{-\ell}$ of the tree, so these fractions can sum to at most 1.`}</P>
              <Result
                name="Kraft-McMillan inequality"
                tex={r`\sum_i 2^{-\ell_i}\le 1`}
                when={r`Necessary for any uniquely decodable code, and sufficient to build a prefix-free code with lengths $\ell_i$. Allowing look-ahead codes never beats the best prefix-free code.`}
              />
              <KraftFigure />
              <Ask
                question="Which codeword lengths can form a binary prefix-free code for five symbols?"
                options={[
                  {
                    text: '1, 2, 3, 4, 4',
                    right: true,
                    reply: r`$\frac12+\frac14+\frac18+\frac1{16}+\frac1{16}=1$, using the Kraft budget exactly.`,
                  },
                  {
                    text: '1, 2, 2, 3, 3',
                    reply: r`$\frac12+\frac14+\frac14=1$ already fills the budget with two symbols left over.`,
                  },
                  {
                    text: '2, 2, 2, 2, 5',
                    reply: r`Four codewords of length 2 already sum to 1, leaving no room for a fifth.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'bound',
          title: 'Entropy lower bound and Huffman coding',
          body: (
            <>
              <Result
                name="Lower bound on average length"
                tex={r`\bar L=\sum_i p_i\ell_i \;\ge\; H(X)`}
                when={r`Equality holds only when $\ell_i=\log_2(1/p_i)$ is an integer for every symbol, i.e. all $p_i$ are powers of $\frac12$.`}
              />
              <Derivation
                title="Three-line proof from Gibbs and Kraft"
                steps={[
                  {
                    say: r`Define a valid distribution $q_i$ from the lengths, with $S=\sum_j 2^{-\ell_j}\le 1$.`,
                    tex: r`q_i=\frac{2^{-\ell_i}}{S}\quad\Rightarrow\quad \ell_i=\log_2\frac{1}{q_i}-\log_2 S`,
                  },
                  {
                    say: 'Take the expectation over the source $p$.',
                    tex: r`\bar L=\sum_i p_i\log_2\frac1{q_i}+\log_2\frac1S`,
                  },
                  {
                    say: r`The first term is at least $H(X)$ by Gibbs's inequality, and $\log_2(1/S)\ge 0$ by Kraft.`,
                  },
                ]}
              />
              <P>{r`The **Huffman** algorithm constructs an optimal prefix code: repeatedly merge the two lowest-probability symbols into one combined node until one root remains, then assign 0 and 1 along the tree branches. Its average length always satisfies $H(X)\le\bar L<H(X)+1$.`}</P>
              <P>{r`Rounding adds less than 1 bit per codeword, which matters when entropy is small. A binary source with $\Pr(1)=0.1$ has $H(X)=0.469$ bits/symbol, yet any single-symbol code must spend 1 bit per symbol. Coding blocks of $N$ symbols amortizes the overhead across the block:`}</P>
              <Eq>{r`H(X)\;\le\;\frac{\bar L_N}{N}\;<\;H(X)+\frac1N`}</Eq>
              <BlockCodingFigure />
            </>
          ),
        },
        {
          id: 'large-numbers',
          title: 'Concentration of averages and sphere hardening',
          body: (
            <>
              <P>{r`As block length $N$ grows, averages become sharply predictable. For $N$ independent samples with mean $\mu$ and variance $\sigma^2$, the sample mean $\hat\mu$ has variance $\sigma^2/N$, and Chebyshev's inequality bounds deviations:`}</P>
              <Eq>{r`\Pr\big(|\hat\mu-\mu|>\delta\big)\le\frac{\sigma^2}{N\delta^2}`}</Eq>
              <P>{r`For bounded or Gaussian variables the true tail decays exponentially in $N$, so doubling $N$ roughly squares a small failure probability.`}</P>
              <P>{r`Gaussian noise vectors illustrate this geometrically. One sample $w_n\sim\mathcal N(0,\sigma^2)$ fluctuates widely, but for $N$ independent samples the average squared amplitude $\frac1N\sum_{n=1}^N w_n^2$ concentrates tightly around $\sigma^2$. The vector length $\|\mathbf w\|=\sqrt{\sum w_n^2}$ therefore concentrates on a thin shell of radius $\sqrt{N}\,\sigma$. This phenomenon is **sphere hardening**.`}</P>
              <SphereHardeningFigure />
            </>
          ),
        },
        {
          id: 'typical',
          title: 'Typical sequences',
          body: (
            <>
              <P>{r`Applying the law of large numbers to the random variable $\log_2\frac1{p(X_n)}$ shows that the per-symbol surprise of an $N$-symbol block converges to the entropy:`}</P>
              <Eq>{r`\frac1N\log_2\frac{1}{p(\mathbf x)}=\frac1N\sum_{n=1}^N\log_2\frac1{p(x_n)}\;\longrightarrow\;H(X)`}</Eq>
              <P>{r`Fix a small tolerance $\delta>0$ and call a sequence **typical** if $\frac1N\log_2\frac1{p(\mathbf x)}$ lies within $\delta$ of $H(X)$. Almost every sequence generated at large $N$ falls in this typical set, and every sequence inside it has nearly the same probability $2^{-NH(X)}$. Because their probabilities sum to almost 1, there must be roughly $2^{NH(X)}$ typical sequences (within factors of $2^{\pm N\delta}$).`}</P>
              <Result
                name="Asymptotic equipartition property (AEP)"
                tex={r`p(\mathbf x)\approx 2^{-NH(X)},\qquad \text{number of typical sequences}\approx 2^{NH(X)}`}
                when={r`Memoryless source, large $N$, small $\delta$. When $H(X)<\log_2 N_x$ and $\delta<\log_2 N_x - H(X)$, typical sequences form a vanishing fraction of all $N_x^N$ sequences.`}
              />
              <TypicalSetFigure />
              <Slip>{r`The single most probable sequence is usually not typical. For $\Pr(1)=0.2$ and $N=1000$, the all-zero sequence has the highest individual probability ($0.8^{1000}$), yet almost every sequence you draw has close to 200 ones.`}</Slip>
            </>
          ),
        },
        {
          id: 'theorem',
          title: 'The source coding theorem',
          body: (
            <>
              <P>{r`Typicality yields a direct lossless block code:`}</P>
              <List
                items={[
                  r`If $\mathbf x$ is typical, send $0$ followed by its index in the typical set: at most $N(H(X)+\delta)+2$ bits.`,
                  r`Otherwise, send $1$ followed by the uncompressed block: at most $N\log_2 N_x+2$ bits.`,
                ]}
              />
              <P>{r`Decoding is exact, and the average rate per symbol satisfies`}</P>
              <Eq>{r`\begin{aligned}\frac{\bar L}{N}\le H(X)&+\delta+\frac2N\\&+\Pr(\text{not typical})\,\log_2N_x\end{aligned}`}</Eq>
              <P>{r`As $N\to\infty$, both $\frac2N$ and $\Pr(\text{not typical})$ go to 0, while $\delta$ can be made arbitrarily small.`}</P>
              <Result
                name="Source coding theorem"
                tex={r`\begin{aligned}\text{rate}>H(X)&:\ \text{lossless coding possible}\\\text{rate}<H(X)&:\ \text{lossless coding impossible}\end{aligned}`}
              />
              <P>{r`An optimal compressor removes all redundancy, leaving output bits that behave like independent fair coin flips (otherwise they could be compressed further). That is why the channel coding lessons assume uniform, independent message bits.`}</P>
            </>
          ),
        },
      ]}
    />
  )
}
