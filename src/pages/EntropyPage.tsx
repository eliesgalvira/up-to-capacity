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
      lead="A weather station in the desert sends one symbol a day: sun or rain. The days it says sun teach you almost nothing. Entropy puts a number on that."
      sections={[
        {
          id: 'surprise',
          title: 'Information is surprise',
          body: (
            <>
              <P>{r`An event of probability $p$ carries $\log_2(1/p)$ bits. A fair coin gives 1 bit, a one-in-1024 event gives 10 bits, and a certain event gives nothing. The logarithm is what makes independent events add up: $\log\frac{1}{pq} = \log\frac1p + \log\frac1q$.`}</P>
              <P>{r`A source emits symbol $x_i$ with probability $p_i$. Its **entropy** is the average information per symbol.`}</P>
              <Result
                name="Entropy"
                tex={r`H(X) = \sum_i p_i \log_2 \frac{1}{p_i}\ \text{bits}`}
                when={r`A symbol with $p_i=0$ adds nothing, because $p\log\frac1p \to 0$.`}
              />
              <P>{r`Change the weights below. The rare symbols carry the most bits, but they are rare, so the average peaks when all four are equally likely.`}</P>
              <SymbolWeightsFigure />
              <P>{r`With two symbols the entropy depends on one number and gets its own name, the binary entropy function:`}</P>
              <Eq>{r`F(p) = p\log_2\frac1p + (1-p)\log_2\frac{1}{1-p}, \qquad F(0)=F(1)=0,\quad F(\tfrac12)=1`}</Eq>
              <P>{r`Keep a few values in memory for quick checks: $F(0.11)\approx 0.5$, $F(0.1)\approx 0.469$, $F(0.2)\approx 0.722$, $F(0.25)\approx 0.811$.`}</P>
            </>
          ),
        },
        {
          id: 'inequalities',
          title: 'Three inequalities do most of the work',
          body: (
            <>
              <P>{r`Nearly every proof in this subject uses one of these.`}</P>
              <P>{r`**Logarithm.** The curve $\ln x$ lies below its tangent at 1, so $\ln x \le x-1$, with equality only at $x=1$.`}</P>
              <P>{r`**Jensen.** For a convex function the average of the values is at least the value of the average, $\E[g(X)] \ge g(\E[X])$. For a concave function such as the logarithm the sign flips. Equality needs $X$ to be constant, or $g$ to be a straight line where $X$ lives.`}</P>
              <P>{r`**Gibbs.** If you measure information with the wrong distribution $q$, the average can only grow:`}</P>
              <Result
                name="Gibbs inequality"
                tex={r`\sum_i p_i\log\frac{1}{p_i} \;\le\; \sum_i p_i\log\frac{1}{q_i}`}
                when={r`Equality only when $q=p$. The gap is the Kullback-Leibler divergence $D(p\,\|\,q)=\sum_i p_i\log\frac{p_i}{q_i}\ge 0$.`}
              />
              <Derivation
                title="Prove it from the logarithm inequality"
                steps={[
                  {
                    say: r`Write minus the divergence and apply $\ln x \le x-1$ to $x = q_i/p_i$, over the symbols with $p_i>0$.`,
                    tex: r`\begin{aligned}-D(p\|q)&=\frac{1}{\ln 2}\sum_i p_i\ln\frac{q_i}{p_i}\\&\le \frac{1}{\ln 2}\sum_i p_i\left(\frac{q_i}{p_i}-1\right)\end{aligned}`,
                  },
                  {
                    say: 'The right side is a difference of two sums of probabilities. The first is at most 1 and the second is exactly 1.',
                    tex: r`\frac{1}{\ln 2}\Big(\sum_i q_i - \sum_i p_i\Big)\le 0`,
                  },
                ]}
              />
              <Slip>{r`$D(p\,\|\,q)$ is not a distance. Swapping $p$ and $q$ changes its value, and it is infinite when $q$ gives zero probability to something that $p$ can produce.`}</Slip>
            </>
          ),
        },
        {
          id: 'maximum',
          title: 'Which source has the most entropy?',
          body: (
            <>
              <P>{r`Put the uniform distribution $q_i = 1/N$ into Gibbs. The right side becomes $\log N$ whatever $p$ is, so $H(X)\le \log_2 N$, and only the uniform source gets there.`}</P>
              <P>{r`The same trick works with side information. Suppose each symbol has a value $z_i$ and you only know the mean $\mu$. Among all distributions with that mean, the one with the most entropy adds no assumption of its own. It is an exponential:`}</P>
              <Result
                name="Maximum entropy with a fixed mean"
                tex={r`p_i = \frac{e^{\beta z_i}}{\sum_j e^{\beta z_j}}, \qquad \beta \text{ chosen so that } \sum_i p_i z_i=\mu`}
                when={r`With $\beta=0$ it is uniform. As $\beta$ grows, the largest value takes everything. Machine learning calls this function softmax.`}
              />
              <MaxEntropyFigure />
              <Derivation
                title="Where the exponential comes from"
                steps={[
                  {
                    say: 'Maximise the entropy in nats with one multiplier per constraint.',
                    tex: r`\begin{aligned}\mathcal L = -\sum_i p_i\ln p_i&-\alpha\Big(\sum_i p_i-1\Big)\\&+\beta\Big(\sum_i p_i z_i-\mu\Big)\end{aligned}`,
                  },
                  {
                    say: 'Set the derivative with respect to each probability to zero.',
                    tex: r`-\ln p_i-1-\alpha+\beta z_i=0 \;\Rightarrow\; p_i\propto e^{\beta z_i}`,
                  },
                  {
                    say: r`Normalising removes $\alpha$. If you maximise the Gini diversity $1-\sum p_i^2$ instead, the same steps give a straight line in $z_i$, clipped at zero. That version can discard symbols completely. With entropy every symbol keeps some probability, as long as $\mu$ lies strictly between the smallest and the largest $z_i$.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'joint',
          title: 'Two variables at once',
          body: (
            <>
              <P>{r`Treat the pair $(X,Y)$ as one source with its own entropy $H(X,Y)$. Compare it with a source that has the same marginals but independent parts, $q(x,y)=p(x)p(y)$. Gibbs gives the **independence bound**`}</P>
              <Eq>{r`H(X,Y)\le H(X)+H(Y),`}</Eq>
              <P>{r`with equality only for independent variables. The gap is what the two variables have in common, the **mutual information**:`}</P>
              <Result
                name="Mutual information"
                tex={r`\begin{aligned} I(X;Y) &= H(X)+H(Y)-H(X,Y)\\ &= H(X)-H(X|Y)\\ &= H(Y)-H(Y|X)\;\ge 0\end{aligned}`}
              />
              <P>{r`The conditional entropies come from the chain rule, $H(X,Y)=H(X)+H(Y|X)$. Each one is an average: $H(Y|X)=\sum_x p(x)\,H(Y|X{=}x)$.`}</P>
              <JointEntropyFigure />
              <Ask
                question={r`Set $\Pr(Y=1\mid X=0)=0.3$ and $\Pr(Y=1\mid X=1)=0.3$. What happens to the shared part?`}
                options={[
                  {
                    text: 'It vanishes, because Y no longer depends on X.',
                    right: true,
                    reply: r`Both rows of the channel are equal, so seeing $Y$ tells you nothing about $X$ and $H(X,Y)=H(X)+H(Y)$.`,
                  },
                  {
                    text: 'It becomes 0.3 bits.',
                    reply: r`The value 0.3 is a probability. $I(X;Y)$ compares the two conditional distributions, and here they are identical.`,
                  },
                  {
                    text: 'It stays equal to the entropy of Y.',
                    reply: r`That would need $H(Y|X)=0$, so $Y$ would have to be determined by $X$.`,
                  },
                ]}
              />
              <Slip>{r`Conditioning lowers entropy *on average*. For one particular value $y$, $H(X|Y{=}y)$ can be larger than $H(X)$.`}</Slip>
            </>
          ),
        },
        {
          id: 'grouping',
          title: 'Split a choice into two steps',
          body: (
            <>
              <P>{r`You can reveal a symbol in stages: first say whether it was $x_1$, then, if it was not, say which of the others. The information adds up.`}</P>
              <Result
                name="Grouping property"
                tex={r`\begin{aligned}H(p_1,\dots,p_N)&=F(p_1)\\&\quad+(1-p_1)\,H\!\left(\tfrac{p_2}{1-p_1},\dots,\tfrac{p_N}{1-p_1}\right)\end{aligned}`}
              />
              <P>{r`The second term is the entropy of $N-1$ symbols, so it is at most $\log_2(N-1)$. That gives a bound for a source whose first probability is known,`}</P>
              <Eq>{r`H(X)\le F(p_1)+(1-p_1)\log_2(N-1),`}</Eq>
              <P>{r`which returns in [lesson 4](/coding-theorem#converse) as Fano's inequality.`}</P>
              <P>{r`Other entropies exist. The Rényi family $H_\alpha=\frac{1}{1-\alpha}\log\sum_i p_i^\alpha$ contains Shannon's as the limit $\alpha\to1$ and the collision entropy $H_2=-\log\sum_i p_i^2$. Outside $\alpha\to 1$ the chain rule fails, so they do not measure channel rates the way Shannon's does.`}</P>
            </>
          ),
        },
      ]}
    />
  )
}
