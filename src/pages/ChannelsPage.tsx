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
      lead="A channel takes a symbol and hands back another one, sometimes the wrong one. Its capacity is the largest amount of information that can cross it per use."
      sections={[
        {
          id: 'model',
          title: 'A channel is a table of probabilities',
          body: (
            <>
              <P>{r`A **discrete memoryless channel** is described by $p(y|x)$: the chance of receiving $y$ when $x$ was sent. Each use is independent of the others. Written as a matrix with one row per input, every row adds up to 1.`}</P>
              <Eq>{r`\text{BSC: }\begin{bmatrix}1-p&p\\p&1-p\end{bmatrix}\qquad\text{BEC: }\begin{bmatrix}1-p&p&0\\0&p&1-p\end{bmatrix}\qquad\text{Z: }\begin{bmatrix}1&0\\p&1-p\end{bmatrix}`}</Eq>
              <P>{r`In the binary symmetric channel (BSC) any bit may flip. In the binary erasure channel (BEC) the receiver knows which bits were lost. In the Z-channel only the ones are fragile. Some books write the matrix with one column per input, so check before you add things up.`}</P>
              <P>{r`Two conditional entropies describe what the channel does:`}</P>
              <List
                items={[
                  r`**Randomness** $H(Y|X)$ is what the noise adds: how uncertain the output is when you know the input.`,
                  r`**Equivocation** $H(X|Y)$ is what the noise destroys: how uncertain you still are about the input after seeing the output.`,
                ]}
              />
              <P>{r`Mutual information can be counted from either end, $I(X;Y)=H(X)-H(X|Y)=H(Y)-H(Y|X)$. The second form is usually the easy one, because $H(Y|X)$ comes straight from the rows of the matrix.`}</P>
            </>
          ),
        },
        {
          id: 'capacity',
          title: 'Capacity is the best you can do with the input',
          body: (
            <>
              <P>{r`The channel is given, but you choose how often to use each input. Pick the best mix.`}</P>
              <Result
                name="Capacity of a discrete memoryless channel"
                tex={r`C=\max_{p(x)} I(X;Y)\ \text{bits per channel use}`}
              />
              <ChannelExplorerFigure />
              <P>{r`Try the Z-channel with $p=0.5$. The best mix uses the fragile symbol only 40% of the time. Even when $p$ gets close to 1 the best share of ones does not fall to zero: it tends to $1/e\approx 0.37$.`}</P>
              <Table
                head={['Channel', r`$I(X;Y)$`, 'Capacity', 'Best input']}
                rows={[
                  ['BSC', r`$H(Y)-F(p)$`, r`$1-F(p)$`, 'both equally likely'],
                  ['BEC', r`$(1-p)\,H(X)$`, r`$1-p$`, 'both equally likely'],
                  [
                    'Z',
                    r`$F\big(q(1-p)\big)-q\,F(p)$`,
                    r`$\log_2\!\big(1+(1-p)\,p^{\,p/(1-p)}\big)$`,
                    'fewer fragile symbols',
                  ],
                ]}
              />
              <Derivation
                title="Find the capacity of the Z-channel"
                steps={[
                  {
                    say: r`Let $q$ be the share of ones and $s=q(1-p)$ the chance of receiving a one. Only the row of the input 1 is random.`,
                    tex: r`I=F(s)-q\,F(p)=F(s)-s\,k,\qquad k=\frac{F(p)}{1-p}`,
                  },
                  {
                    say: r`Use $F'(s)=\log_2\frac{1-s}{s}$ and set the derivative to zero.`,
                    tex: r`\log_2\frac{1-s}{s}=k\;\Rightarrow\; s=\frac{1}{1+2^{k}}`,
                  },
                  {
                    say: 'Put it back and simplify.',
                    tex: r`C=\log_2\!\big(1+2^{-k}\big)=\log_2\!\big(1+(1-p)\,p^{\,p/(1-p)}\big)`,
                  },
                  {
                    say: r`At $p=\frac12$ this gives $s=\frac15$, $q=0.4$ and $C=\log_2 1.25=0.322$ bits.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'symmetric',
          title: 'Symmetric channels need no optimisation',
          body: (
            <>
              <P>{r`Call a channel **symmetric** when all rows are reorderings of one row and all columns are reorderings of one column. Then every input suffers the same randomness, and equally likely inputs make the output equally likely, which is the most entropy it can have.`}</P>
              <Result
                name="Capacity of a symmetric channel"
                tex={r`C=\log_2 N_y-H(\text{one row})`}
                when="Reached with equally likely inputs."
              />
              <P>{r`Example: a keyboard with 4 keys where each press gives the right letter or the next one with equal chance. Each row holds $\{\frac12,\frac12\}$, so $C=\log_2 4-1=1$ bit. You can reach it without any code: use only keys 1 and 3, which never collide.`}</P>
              <Slip>{r`The erasure channel is not symmetric in this sense, since its three columns are not reorderings of each other. Its output is uniform only when $p=\frac13$, so the formula $\log_2 3-F(p)$ gives too much for every other $p$.`}</Slip>
              <Ask
                question={r`A channel has 8 inputs and 8 outputs. Each input arrives intact with probability $\frac12$ or lands on one particular wrong output with probability $\frac12$, in a symmetric pattern. What is $C$?`}
                options={[
                  {
                    text: '2 bits per use',
                    right: true,
                    reply: r`$\log_2 8-H(\frac12,\frac12)=3-1=2$.`,
                  },
                  {
                    text: '1.5 bits per use',
                    reply: r`Half the symbols are wrong, but the receiver narrows each one down to two candidates. The loss is $H(\frac12,\frac12)=1$ bit out of 3.`,
                  },
                  {
                    text: '3 bits per use',
                    reply: r`That is $H(Y)$. Subtract the randomness of one row.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'combine',
          title: 'Channels in a row and side by side',
          body: (
            <>
              <P>{r`**In a row.** If $X\to Y\to Z$, where $Z$ depends on $X$ only through $Y$, then processing cannot create information.`}</P>
              <Result
                name="Data processing inequality"
                tex={r`I(X;Z)\le I(X;Y)`}
              />
              <P>{r`Chain $n$ symmetric hops with flip probability $p$ and the end-to-end flip probability is $\frac12\big(1-(1-2p)^n\big)$, which creeps up to $\frac12$. A relay that decodes and encodes again starts each hop clean, so the whole chain keeps the capacity of its worst hop. This is the main advantage of digital links.`}</P>
              <CascadeFigure />
              <Sub>Side by side</Sub>
              <P>{r`Two channels used at the same time with independent noise simply add: $C=C_1+C_2$.`}</P>
              <P>{r`A switch that sends each symbol through channel 1 *or* channel 2, where the receiver can tell which, behaves differently. The choice itself carries information:`}</P>
              <Eq>{r`2^{C}=2^{C_1}+2^{C_2}`}</Eq>
              <P>{r`Two noiseless binary channels behind such a switch make 4 distinguishable symbols, so $C=2$ bits. Adding one clean symbol ($C_2=0$) to a BSC gives $\log_2\big(2^{1-F(p)}+1\big)$, which is at least 1 bit even when $p=\frac12$.`}</P>
              <Derivation
                title="Why the powers of two add"
                steps={[
                  {
                    say: r`Use channel 1 a share $a$ of the time. The receiver sees which one was used, so the switch contributes $F(a)$.`,
                    tex: r`I=F(a)+aC_1+(1-a)C_2`,
                  },
                  {
                    say: 'Set the derivative to zero.',
                    tex: r`\log_2\frac{1-a}{a}+C_1-C_2=0\;\Rightarrow\; a=\frac{2^{C_1}}{2^{C_1}+2^{C_2}}`,
                  },
                  {
                    say: r`Substitute and the maximum is $\log_2(2^{C_1}+2^{C_2})$.`,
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
