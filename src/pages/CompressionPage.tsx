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
      lead="Morse gave E a single dot and Q four marks. Compression follows the same idea to its limit, and the limit turns out to be the entropy."
      sections={[
        {
          id: 'prefix',
          title: 'Codewords compete for space',
          body: (
            <>
              <P>{r`Give short codewords to common symbols and long ones to rare symbols. To read each codeword at the moment it ends, no codeword may be the beginning of another. Such a code is called **prefix-free**. Codes that make the receiver wait and look ahead can work too, but the best of them is no shorter.`}</P>
              <P>{r`A codeword of length $\ell$ blocks a share $2^{-\ell}$ of all longer strings. The shares cannot add up to more than 1.`}</P>
              <Result
                name="Kraft-McMillan inequality"
                tex={r`\sum_i 2^{-\ell_i}\le 1`}
                when={r`Every uniquely decodable code satisfies it, and any set of lengths that satisfies it can be turned into a prefix-free code.`}
              />
              <KraftFigure />
              <Ask
                question="Which lengths can you use for five symbols?"
                options={[
                  {
                    text: '1, 2, 3, 4, 4',
                    right: true,
                    reply: r`$\frac12+\frac14+\frac18+\frac1{16}+\frac1{16}=1$. The budget is used up exactly.`,
                  },
                  {
                    text: '1, 2, 2, 3, 3',
                    reply: r`$\frac12+\frac14+\frac14$ already spends the whole budget, and two codewords are left.`,
                  },
                  {
                    text: '2, 2, 2, 2, 5',
                    reply: r`The four codewords of length 2 cover every string, so there is no room for a fifth.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'bound',
          title: 'No code beats the entropy',
          body: (
            <>
              <Result
                name="Lower bound on average length"
                tex={r`\bar L=\sum_i p_i\ell_i \;\ge\; H(X)`}
                when={r`Equality needs $\ell_i=\log_2(1/p_i)$ for every symbol, which is possible only if all probabilities are powers of $\frac12$.`}
              />
              <Derivation
                title="Gibbs and Kraft give the bound in three lines"
                steps={[
                  {
                    say: r`Turn the lengths into a distribution, with $S=\sum_j 2^{-\ell_j}\le 1$.`,
                    tex: r`q_i=\frac{2^{-\ell_i}}{S}\quad\Rightarrow\quad \ell_i=\log\frac{1}{q_i}-\log S`,
                  },
                  {
                    say: 'Average over the source.',
                    tex: r`\bar L=\sum_i p_i\log\frac1{q_i}+\log\frac1S`,
                  },
                  {
                    say: r`The first term is at least $H(X)$ by Gibbs. The second is at least 0 by Kraft.`,
                  },
                ]}
              />
              <P>{r`The **Huffman** algorithm finds the best prefix code. Merge the two least likely symbols into one, repeat until a single node is left, and read the bits back from the root. Its average length always satisfies $H(X)\le\bar L<H(X)+1$.`}</P>
              <P>{r`That last bit of waste hurts when the entropy is small. A source with $\Pr(1)=0.1$ has 0.469 bits per symbol, yet a code for single symbols spends 1 bit on each. The remedy is to code blocks of $N$ symbols, since the waste is then shared among them:`}</P>
              <Eq>{r`H(X)\;\le\;\frac{\bar L_N}{N}\;<\;H(X)+\frac1N`}</Eq>
              <BlockCodingFigure />
            </>
          ),
        },
        {
          id: 'large-numbers',
          title: 'Long averages stop being random',
          body: (
            <>
              <P>{r`To see why the bound can always be reached, look at what happens to averages. Take $N$ independent samples with mean $\mu$ and variance $\sigma^2$. Their sample mean has variance $\sigma^2/N$, and Chebyshev's inequality turns that into a probability:`}</P>
              <Eq>{r`\Pr\big(|\hat\mu-\mu|>\delta\big)\le\frac{\sigma^2}{N\delta^2}`}</Eq>
              <P>{r`The true decay is much faster. For typical noise models it is exponential in $N$, so doubling the length squares a small error probability.`}</P>
              <P>{r`Noise vectors show it well. One Gaussian sample can be anything. The length of a vector of $N$ samples is $\sqrt{N\cdot\text{average of }w_n^2}$, which settles at $\sqrt N\,\sigma$. In high dimension the noise lives on a thin shell. This is called **sphere hardening**.`}</P>
              <SphereHardeningFigure />
            </>
          ),
        },
        {
          id: 'typical',
          title: 'Typical sequences',
          body: (
            <>
              <P>{r`Apply the same law to information. A sequence of $N$ independent symbols has`}</P>
              <Eq>{r`\frac1N\log\frac{1}{p(\mathbf x)}=\frac1N\sum_{n=1}^N\log\frac1{p(x_n)}\;\longrightarrow\;H(X)`}</Eq>
              <P>{r`So nearly every sequence you will ever see has probability close to $2^{-NH(X)}$. Those are the **typical** sequences. To be precise, fix a small tolerance $\delta$ and call a sequence typical if $\frac1N\log_2\frac1{p(\mathbf x)}$ lies within $\delta$ of $H(X)$. For large $N$ the typical sequences have almost all the probability, so there must be about $2^{NH(X)}$ of them, up to a factor $2^{\pm N\delta}$.`}</P>
              <Result
                name="Asymptotic equipartition"
                tex={r`p(\mathbf x)\approx 2^{-NH(X)},\qquad \text{number of typical sequences}\approx 2^{NH(X)}`}
                when={r`For a memoryless source, large $N$ and small $\delta$. If $\delta$ is smaller than $\log_2N_x-H(X)$, the typical sequences are a vanishing share of all $N_x^N$ sequences.`}
              />
              <TypicalSetFigure />
              <Slip>{r`The most likely sequence is usually not typical. With $\Pr(1)=0.2$ and a small $\delta$ the single most likely sequence is all zeros, and you will practically never see it when $N$ is large.`}</Slip>
            </>
          ),
        },
        {
          id: 'theorem',
          title: 'The source coding theorem',
          body: (
            <>
              <P>{r`Now build a code that anyone can analyse:`}</P>
              <List
                items={[
                  r`If the sequence is typical, send a 0 and then its index in the list of typical sequences, at most $N(H(X)+\delta)+1$ bits.`,
                  r`Otherwise send a 1 and then the raw sequence, at most $N\log_2 N_x+1$ bits.`,
                ]}
              />
              <P>{r`Nothing is ever lost, and the average rate satisfies`}</P>
              <Eq>{r`\begin{aligned}\frac{\bar L}{N}\le H(X)&+\delta+\frac2N\\&+\Pr(\text{not typical})\,\log_2N_x\end{aligned}`}</Eq>
              <P>{r`As $N$ grows the last two terms vanish, and $\delta$ can be as small as you like.`}</P>
              <Result
                name="Source coding theorem"
                tex={r`\begin{aligned}\text{rate}>H(X)&:\ \text{lossless compression is possible}\\\text{rate}<H(X)&:\ \text{it is not}\end{aligned}`}
              />
              <P>{r`A good compressor outputs bits that look like fair coin flips. If they did not, they could be compressed again. That is why the next lessons feed channels with equally likely bits.`}</P>
            </>
          ),
        },
      ]}
    />
  )
}
