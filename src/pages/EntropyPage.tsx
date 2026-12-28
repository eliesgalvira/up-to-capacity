import { Ask, Derivation, Result, Slip } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, P } from '@/components/Tex.tsx'
import {
  JointEntropyFigure,
  MaxEntropyFigure,
  SymbolWeightsFigure,
} from '@/figures/entropy.tsx'

const r = String.raw

export function EntropyPage() {
  return (
    <Lesson
      lead="Suppose a desert weather station reports sun 99% of the time and rain 1%. Hearing 'sun' confirms what you already expected; hearing 'rain' tells you far more. Entropy measures the average information per symbol."
      sections={[
        {
          id: 'surprise',
          title: 'Information and surprise',
          body: (
            <>
              <P>{r`An outcome with probability $p$ carries $\log_2(1/p)$ bits of information. A fair coin ($p=\frac12$) gives 1 bit, a one-in-1024 outcome gives 10 bits, and a certain outcome ($p=1$) gives 0. We use a logarithm so independent events add: if two independent events have probabilities $p$ and $q$, seeing both has probability $pq$ and information $\log_2\frac{1}{pq}=\log_2\frac1p+\log_2\frac1q$.`}</P>
              <P>{r`For a source that emits symbol $x_i$ with probability $p_i$, the **entropy** $H(X)$ is the average information per symbol:`}</P>
              <Result
                name="Entropy"
                tex={r`H(X) = \sum_i p_i \log_2 \frac{1}{p_i}\ \text{bits}`}
                when={r`By convention $0\log_2(1/0)=0$, since $\lim_{p\to0}p\log_2(1/p)=0$.`}
              />
              <P>{r`Adjust the symbol weights below. Rare symbols carry more bits each time they occur, while common symbols occur more often; the average reaches its peak of $\log_2 4=2$ bits when all four symbols are equally likely.`}</P>
              <SymbolWeightsFigure />
              <P>{r`For a binary source with probabilities $p$ and $1-p$, entropy is the **binary entropy function** $F(p)$:`}</P>
              <Eq>{r`F(p) = p\log_2\frac1p + (1-p)\log_2\frac{1}{1-p}, \qquad F(0)=F(1)=0,\quad F(\tfrac12)=1`}</Eq>
              <P>{r`Useful reference values: $F(0.1)\approx 0.469$, $F(0.11)\approx 0.500$, $F(0.2)\approx 0.722$, and $F(0.25)\approx 0.811$.`}</P>
            </>
          ),
        },
        {
          id: 'inequalities',
          title: 'Three core inequalities',
          body: (
            <>
              <P>{r`Most capacity and compression bounds follow from three inequalities:`}</P>
              <P>{r`**Logarithm bound.** Because $\ln x$ is concave, it stays below its tangent line at $x=1$: $\ln x \le x-1$, with equality only at $x=1$.`}</P>
              <P>{r`**Jensen's inequality.** For any convex function $g$, the average of $g(X)$ is at least $g$ evaluated at the average: $\E[g(X)] \ge g(\E[X])$. For a concave function such as $\log$, the inequality reverses. Equality holds only if $X$ is constant or $g$ is linear across the values $X$ takes.`}</P>
              <P>{r`**Gibbs's inequality.** Measuring a source $p$ with any other distribution $q$ can only increase the average codeword length:`}</P>
              <Result
                name="Gibbs's inequality"
                tex={r`\sum_i p_i\log\frac{1}{p_i} \;\le\; \sum_i p_i\log\frac{1}{q_i}`}
                when={r`Equality holds only when $q=p$. The excess is the Kullback-Leibler divergence $D(p\,\|\,q)=\sum_i p_i\log\frac{p_i}{q_i}\ge 0$.`}
              />
              <Derivation
                title="Proof from the logarithm bound"
                steps={[
                  {
                    say: r`Write $-D(p\,\|\,q)$ and apply $\ln x \le x-1$ with $x = q_i/p_i$ over all symbols with $p_i>0$.`,
                    tex: r`\begin{aligned}-D(p\|q)&=\frac{1}{\ln 2}\sum_i p_i\ln\frac{q_i}{p_i}\\&\le \frac{1}{\ln 2}\sum_i p_i\left(\frac{q_i}{p_i}-1\right)\end{aligned}`,
                  },
                  {
                    say: r`Since $\sum_{p_i>0} q_i \le 1$ and $\sum_{p_i>0} p_i = 1$, the difference is at most zero.`,
                    tex: r`\frac{1}{\ln 2}\Big(\sum_i q_i - \sum_i p_i\Big)\le 0`,
                  },
                ]}
              />
              <Slip>{r`$D(p\,\|\,q)$ is asymmetric: swapping $p$ and $q$ can change its value. It is also infinite if $q_i=0$ for any symbol with $p_i>0$.`}</Slip>
            </>
          ),
        },
        {
          id: 'maximum',
          title: 'Maximum entropy',
          body: (
            <>
              <P>{r`Setting $q_i=1/N$ in Gibbs's inequality gives $H(X)\le \log_2 N$ for any source on $N$ symbols, with equality only for the uniform distribution.`}</P>
              <P>{r`With a constraint, the same idea applies. Suppose symbol $i$ has numerical value $z_i$ and the mean $\sum_i p_i z_i = \mu$ is fixed. The distribution with the highest entropy subject to that mean is exponential in $z_i$:`}</P>
              <Result
                name="Maximum entropy with a fixed mean"
                tex={r`p_i = \frac{e^{\beta z_i}}{\sum_j e^{\beta z_j}}, \qquad \beta \text{ chosen so that } \sum_i p_i z_i=\mu`}
                when={r`At $\beta=0$ the distribution is uniform. As $\beta\to\infty$, all mass concentrates on the largest $z_i$.`}
              />
              <MaxEntropyFigure />
              <Derivation
                title="Lagrange multiplier derivation"
                steps={[
                  {
                    say: 'Maximize entropy in nats with multipliers for normalization and the mean constraint.',
                    tex: r`\begin{aligned}\mathcal L = -\sum_i p_i\ln p_i&-\alpha\Big(\sum_i p_i-1\Big)\\&+\beta\Big(\sum_i p_i z_i-\mu\Big)\end{aligned}`,
                  },
                  {
                    say: 'Set each partial derivative with respect to $p_i$ to zero.',
                    tex: r`-\ln p_i-1-\alpha+\beta z_i=0 \;\Rightarrow\; p_i\propto e^{\beta z_i}`,
                  },
                  {
                    say: r`Normalizing eliminates $\alpha$. Whenever $\mu$ lies strictly between the minimum and maximum of $z_i$, every symbol retains positive probability (unlike maximizing Gini diversity $1-\sum p_i^2$, which produces a clipped line that can assign zero probability).`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'joint',
          title: 'Joint entropy and mutual information',
          body: (
            <>
              <P>{r`A pair $(X,Y)$ has joint entropy $H(X,Y)$. Applying Gibbs's inequality against the product distribution $q(x,y)=p(x)p(y)$ gives the **independence bound**:`}</P>
              <Eq>{r`H(X,Y)\le H(X)+H(Y),`}</Eq>
              <P>{r`with equality only when $X$ and $Y$ are independent. The difference is the **mutual information** $I(X;Y)$: the reduction in uncertainty about $X$ after observing $Y$ (or equivalently, about $Y$ after observing $X$).`}</P>
              <Result
                name="Mutual information"
                tex={r`\begin{aligned} I(X;Y) &= H(X)+H(Y)-H(X,Y)\\ &= H(X)-H(X|Y)\\ &= H(Y)-H(Y|X)\;\ge 0\end{aligned}`}
              />
              <P>{r`The conditional entropies follow from the chain rule $H(X,Y)=H(X)+H(Y|X)$, where $H(Y|X)=\sum_x p(x)\,H(Y|X{=}x)$ is the average entropy of $Y$ given $X$.`}</P>
              <JointEntropyFigure />
              <Ask
                question={r`Set $\Pr(Y=1\mid X=0)=0.3$ and $\Pr(Y=1\mid X=1)=0.3$. What happens to $I(X;Y)$?`}
                options={[
                  {
                    text: 'It drops to 0, because Y is independent of X.',
                    right: true,
                    reply: r`Both conditional distributions of $Y$ are identical, so observing $Y$ gives no information about $X$ and $H(X,Y)=H(X)+H(Y)$.`,
                  },
                  {
                    text: 'It becomes 0.3 bits.',
                    reply: r`0.3 is a probability. $I(X;Y)$ measures how much the distribution of $Y$ depends on $X$, and here it does not depend on $X$ at all.`,
                  },
                  {
                    text: 'It equals H(Y).',
                    reply: r`That requires $H(Y|X)=0$, meaning $X$ determines $Y$ with certainty.`,
                  },
                ]}
              />
              <Slip>{r`Conditioning reduces entropy on average ($H(X|Y)\le H(X)$), but for a specific observation $y$, $H(X|Y{=}y)$ can be larger than $H(X)$.`}</Slip>
            </>
          ),
        },
        {
          id: 'grouping',
          title: 'The grouping property',
          body: (
            <>
              <P>{r`You can reveal a symbol in two stages: first announce whether it is $x_1$ (costing $F(p_1)$ bits), and if it is not (probability $1-p_1$), announce which of the remaining $N-1$ symbols occurred. The average bits add:`}</P>
              <Result
                name="Grouping property"
                tex={r`\begin{aligned}H(p_1,\dots,p_N)&=F(p_1)\\&\quad+(1-p_1)\,H\!\left(\tfrac{p_2}{1-p_1},\dots,\tfrac{p_N}{1-p_1}\right)\end{aligned}`}
              />
              <P>{r`Because the remaining $N-1$ symbols have entropy at most $\log_2(N-1)$, knowing one probability $p_1$ immediately bounds the total entropy:`}</P>
              <Eq>{r`H(X)\le F(p_1)+(1-p_1)\log_2(N-1)`}</Eq>
              <P>{r`This bound becomes Fano's inequality in [lesson 4](/coding-theorem#converse).`}</P>
              <P>{r`Shannon entropy is a special case ($\alpha\to1$) of the Rényi entropy $H_\alpha=\frac{1}{1-\alpha}\log_2\sum_i p_i^\alpha$, which also includes collision entropy $H_2=-\log_2\sum_i p_i^2$. Only at $\alpha\to1$ does the chain rule hold, which is why Shannon entropy governs compression and channel capacity.`}</P>
            </>
          ),
        },
      ]}
    />
  )
}
