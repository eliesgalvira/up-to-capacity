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

const r = String.raw

export function ChannelsPage() {
  return (
    <Lesson
      lead="A noisy channel maps each sent symbol $X$ to a random received symbol $Y$. Its capacity is the maximum mutual information between input and output over all input distributions."
      sections={[
        {
          id: 'model',
          title: 'Transition matrices and conditional entropy',
          body: (
            <>
              <P>{r`A **discrete memoryless channel (DMC)** is defined by transition probabilities $p(y|x)$, the probability of receiving $y$ when $x$ is sent, with independent noise on each use. Written as a matrix with one row per input, each row sums to 1:`}</P>
              <Eq>{r`\text{BSC: }\begin{bmatrix}1-p&p\\p&1-p\end{bmatrix}\qquad\text{BEC: }\begin{bmatrix}1-p&p&0\\0&p&1-p\end{bmatrix}\qquad\text{Z: }\begin{bmatrix}1&0\\p&1-p\end{bmatrix}`}</Eq>
              <P>{r`In the binary symmetric channel (BSC), either bit flips with probability $p$. In the binary erasure channel (BEC), a bit is erased to $?$ with probability $p$, so the receiver knows which positions failed. In the Z-channel, $0$ always arrives intact while $1$ flips to $0$ with probability $p$. (Some textbooks transpose the matrix so columns sum to 1.)`}</P>
              <P>{r`Two conditional entropies separate channel noise from lost information:`}</P>
              <List
                items={[
                  r`$H(Y|X)$ is the output uncertainty added by channel noise when the input is known.`,
                  r`**Equivocation** $H(X|Y)$ is the remaining uncertainty about the input after observing the output.`,
                ]}
              />
              <P>{r`Mutual information can be evaluated as $I(X;Y)=H(X)-H(X|Y)$ or $H(Y)-H(Y|X)$. The second form is usually faster because $H(Y|X)$ is the weighted average of the row entropies.`}</P>
            </>
          ),
        },
        {
          id: 'capacity',
          title: 'Channel capacity',
          body: (
            <>
              <P>{r`The transition probabilities $p(y|x)$ are fixed by the physical medium, while the transmitter controls the input distribution $p(x)$. Maximizing $I(X;Y)$ over $p(x)$ defines the capacity:`}</P>
              <Result
                name="Capacity of a discrete memoryless channel"
                tex={r`C=\max_{p(x)} I(X;Y)\ \text{bits/use}`}
              />
              <ChannelExplorerFigure />
              <P>{r`On the Z-channel at $p=0.5$, the optimal input sends $1$ only 40% of the time: sending fewer noisy ones makes received zeros more reliable. Even as $p\to 1$, the optimal fraction of ones approaches $1/e\approx 0.37$ rather than zero.`}</P>
              <Table
                head={['Channel', r`$I(X;Y)$`, 'Capacity', 'Optimal input']}
                rows={[
                  ['BSC', r`$H(Y)-F(p)$`, r`$1-F(p)$`, 'uniform'],
                  ['BEC', r`$(1-p)\,H(X)$`, r`$1-p$`, 'uniform'],
                  [
                    'Z',
                    r`$F\big(q(1-p)\big)-q\,F(p)$`,
                    r`$\log_2\!\big(1+(1-p)\,p^{\,p/(1-p)}\big)$`,
                    r`$q < 0.5$ (fewer ones)`,
                  ],
                ]}
              />
              <Derivation
                title="Capacity of the Z-channel"
                steps={[
                  {
                    say: r`Let $q=\Pr(X=1)$ and $s=q(1-p)=\Pr(Y=1)$. Only row 1 has nonzero entropy.`,
                    tex: r`I=F(s)-q\,F(p)=F(s)-s\,k,\qquad k=\frac{F(p)}{1-p}`,
                  },
                  {
                    say: r`Differentiate using $F'(s)=\log_2\frac{1-s}{s}$ and set the derivative to zero.`,
                    tex: r`\log_2\frac{1-s}{s}=k\;\Rightarrow\; s=\frac{1}{1+2^{k}}`,
                  },
                  {
                    say: 'Substitute $s$ back into $I$ and simplify.',
                    tex: r`C=\log_2\!\big(1+2^{-k}\big)=\log_2\!\big(1+(1-p)\,p^{\,p/(1-p)}\big)`,
                  },
                  {
                    say: r`At $p=\frac12$, this gives $s=\frac15$, $q=0.4$, and $C=\log_2 1.25=0.322$ bits/use.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'symmetric',
          title: 'Symmetric channels',
          body: (
            <>
              <P>{r`A channel is **symmetric** if every row is a permutation of the first row and every column is a permutation of the first column. Then $H(Y|X)$ is the same for every input, and a uniform input produces a uniform output, maximizing $H(Y)$ at $\log_2 N_y$.`}</P>
              <Result
                name="Capacity of a symmetric channel"
                tex={r`C=\log_2 N_y-H(\text{one row})`}
                when="Achieved by a uniform input distribution."
              />
              <P>{r`Example: a 4-symbol channel where each input arrives either intact or shifted by +1 (mod 4), each with probability $\frac12$. Every row has entropy $H(\frac12,\frac12)=1$ bit, so $C=\log_2 4-1=1$ bit/use. Here you can even reach capacity without coding by using only symbols 0 and 2, whose outputs never overlap.`}</P>
              <Slip>{r`The BEC is not symmetric under this definition because the erasure column differs from the other two columns. Its output is uniform only when $p=\frac13$, so $\log_2 3-F(p)$ overestimates capacity for all other $p$.`}</Slip>
              <Ask
                question={r`An 8-input, 8-output symmetric channel maps each input either to itself (probability $\frac12$) or to one specific wrong output (probability $\frac12$). What is its capacity $C$?`}
                options={[
                  {
                    text: '2 bits/use',
                    right: true,
                    reply: r`$\log_2 8-H(\frac12,\frac12)=3-1=2$ bits/use.`,
                  },
                  {
                    text: '1.5 bits/use',
                    reply: r`Each received symbol narrows the input down to two equally likely candidates, losing $H(\frac12,\frac12)=1$ bit out of 3.`,
                  },
                  {
                    text: '3 bits/use',
                    reply: r`3 bits is $H(Y)$ alone; you still subtract the row entropy $H(Y|X)=1$ bit.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'combine',
          title: 'Channels in series and in parallel',
          subsections: [
            {
              id: 'parallel-switched',
              title: 'Parallel and switched channels',
            },
          ],
          body: (
            <>
              <P>{r`**Series (Markov chain).** If $X\to Y\to Z$ so that $Z$ depends on $X$ only through $Y$, post-processing $Y$ cannot increase mutual information with $X$:`}</P>
              <Result
                name="Data processing inequality"
                tex={r`I(X;Z)\le I(X;Y)`}
              />
              <P>{r`Cascading $n$ identical BSC hops with flip probability $p$ yields an end-to-end flip probability of $\frac12\big(1-(1-2p)^n\big)$, which approaches $\frac12$ as $n$ grows. If each relay instead decodes long codewords and re-encodes them, sufficiently long codes make total error probability arbitrarily small across any fixed number of hops at rates below single-hop capacity.`}</P>
              <CascadeFigure />
              <Sub id="parallel-switched">Parallel and switched channels</Sub>
              <P>{r`Two channels used simultaneously with independent noise add directly: $C=C_1+C_2$.`}</P>
              <P>{r`If the transmitter instead chooses *either* channel 1 or channel 2 on each use, and the receiver can tell which channel was used, the choice itself conveys information:`}</P>
              <Eq>{r`2^{C}=2^{C_1}+2^{C_2}`}</Eq>
              <P>{r`For example, switching between two noiseless binary channels ($C_1=C_2=1$) creates 4 distinct symbols, giving $C=\log_2(2+2)=2$ bits. Adding one clean symbol ($C_2=0$) to a BSC gives $C=\log_2(2^{1-F(p)}+1)$, which stays at least 1 bit even when $p=\frac12$.`}</P>
              <Derivation
                title="Capacity of a channel switch"
                steps={[
                  {
                    say: r`Use channel 1 with probability $a$ and channel 2 with probability $1-a$. Because the receiver sees which channel was active, the choice contributes $F(a)$ bits.`,
                    tex: r`I=F(a)+aC_1+(1-a)C_2`,
                  },
                  {
                    say: 'Set the derivative with respect to $a$ to zero.',
                    tex: r`\log_2\frac{1-a}{a}+C_1-C_2=0\;\Rightarrow\; a=\frac{2^{C_1}}{2^{C_1}+2^{C_2}}`,
                  },
                  {
                    say: r`Substituting $a$ back gives $C=\log_2(2^{C_1}+2^{C_2})$.`,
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
