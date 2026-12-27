import { Ask, Derivation, Result, Slip, Table } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import {
  BranchDensityFigure,
  DiversityFigure,
  HardeningFigure,
  InversionFigure,
} from '@/figures/fading.tsx'

const r = String.raw

export function DiversityPage() {
  return (
    <Lesson
      lead="One antenna in a deep fade is bad luck. Four antennas in a deep fade at the same moment is bad luck four times over."
      sections={[
        {
          id: 'sum',
          title: 'Add up independent branches',
          body: (
            <>
              <P>{r`Put $K$ antennas at the receiver, far enough apart to fade independently, and combine them with MRC. The channel energy becomes $\beta=\sum_{k=1}^K|h_k|^2$. It is small only if *every* term is small.`}</P>
              <P>{r`The sum of $K$ unit exponentials has density`}</P>
              <Eq>{r`f(\beta)=\frac{\beta^{K-1}e^{-\beta}}{(K-1)!},\qquad F(\beta)\approx\frac{\beta^K}{K!}\ \text{near zero}`}</Eq>
              <BranchDensityFigure />
              <Result
                name="Outage with K independent branches"
                tex={r`P_{\text{out}}\approx\frac{1}{K!}\left(\frac{2^R-1}{\gamma}\right)^{K}`}
                when={r`MRC over Rayleigh branches at high SNR. The exponent $K$ is the **diversity order**: the slope of the curve on a log-log plot.`}
              />
              <P>{r`Two different gifts come with $K$ antennas. The **power gain** moves the curve left by $10\log_{10}K$ dB. The **diversity gain** makes it steeper.`}</P>
              <DiversityFigure />
            </>
          ),
        },
        {
          id: 'schemes',
          title: 'Ways to collect the branches',
          body: (
            <>
              <Table
                head={[
                  'Scheme',
                  'Energy seen',
                  'Diversity',
                  'Mean gain',
                  r`Who knows $\mathbf h$`,
                ]}
                rows={[
                  ['Receive MRC', r`$\sum|h_k|^2$`, r`$K$`, r`$K$`, 'receiver'],
                  [
                    'Pick the best antenna',
                    r`$\max|h_k|^2$`,
                    r`$K$`,
                    r`$\sum\frac1k$`,
                    'receiver',
                  ],
                  [
                    'Transmit MRT',
                    r`$\sum|h_k|^2$`,
                    r`$K$`,
                    r`$K$`,
                    'both ends',
                  ],
                  [
                    'Alamouti on 2 antennas',
                    r`$\frac12\sum|h_k|^2$`,
                    '2',
                    '1',
                    'receiver',
                  ],
                  [
                    'Repeat on 2 antennas',
                    r`$\sum|h_k|^2$`,
                    '2',
                    '2',
                    'receiver',
                  ],
                ]}
              />
              <P>{r`Repetition sends the symbol from one antenna and then from the other. It matches receive MRC, but one symbol takes two uses, so the rate is halved.`}</P>
              <P>{r`Picking the best antenna keeps the slope. Its outage is $\big(1-e^{-x}\big)^K\approx x^K$ with $x=(2^R-1)/\gamma$, which is $K!$ times the outage of MRC.`}</P>
              <P>{r`**Transmitting without knowing the channel** is harder. Sending the same signal from both antennas gives $h_1+h_2$, which is one more complex Gaussian: no diversity at all. The **Alamouti code** sends two symbols over two instants:`}</P>
              <Eq>{r`\begin{array}{c|cc} & \text{antenna 1}&\text{antenna 2}\\\hline \text{instant 1}&x_1&x_2\\ \text{instant 2}&x_2^*&-x_1^*\end{array}`}</Eq>
              <Derivation
                title="How the receiver separates the two symbols"
                steps={[
                  {
                    say: 'Conjugate the second sample and stack both.',
                    tex: r`\begin{bmatrix}r_1\\r_2^*\end{bmatrix}=\begin{bmatrix}h_1\\-h_2^*\end{bmatrix}x_1+\begin{bmatrix}h_2\\h_1^*\end{bmatrix}x_2+\text{noise}`,
                  },
                  {
                    say: r`The two columns are orthogonal: $h_1^*h_2-h_2h_1^*=0$. Project on each one and the other symbol disappears.`,
                  },
                  {
                    say: r`Each symbol gets gain $\|\mathbf h\|^2$. It also gets half the power, since two antennas share the budget.`,
                    tex: r`\SNR=\tfrac12\|\mathbf h\|^2\gamma`,
                  },
                ]}
              />
              <Slip>{r`Two transmit antennas with Alamouti have the same slope as two receive antennas with MRC, but lie 3 dB behind. Without channel knowledge the transmitter radiates in all directions and wastes the array gain.`}</Slip>
            </>
          ),
        },
        {
          id: 'outage-capacity',
          title: 'What it does to the rate',
          body: (
            <>
              <P>{r`Set the outage to $\varepsilon$ and solve for the rate:`}</P>
              <Eq>{r`C_\varepsilon\approx\log_2\!\big(1+\gamma\,(K!\,\varepsilon)^{1/K}\big)`}</Eq>
              <P>{r`With $\varepsilon=1\%$ the factor in front of $\gamma$ goes from 0.01 for one antenna to $\sqrt{0.02}=0.14$ for two. At low SNR the second antenna multiplies the rate by 14.`}</P>
              <Ask
                question={r`You need 1% outage at very low SNR. Which upgrade gives more rate, going from 1 to 2 receive antennas, or ten times the power?`}
                options={[
                  {
                    text: 'The second antenna',
                    right: true,
                    reply: r`It multiplies the useful power by about 14. The amplifier multiplies it by 10 and costs a lot more energy.`,
                  },
                  {
                    text: 'Ten times the power',
                    reply: r`At low SNR the rate is proportional to $\gamma(K!\,\varepsilon)^{1/K}$. The power gives ×10. The antenna gives ×14.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'inversion',
          title: 'Undo the fade before sending',
          body: (
            <>
              <P>{r`If the transmitter knows $\beta$, it can send with power proportional to $1/\beta$. The receiver sees a constant SNR, there is no outage and a plain Gaussian-channel code is enough. The mean power limits the level you can hold:`}</P>
              <Result
                name="Zero-outage capacity with channel inversion"
                tex={r`C=\log_2\!\left(1+\frac{\gamma}{\E[1/\beta]}\right)=\log_2\!\big(1+(K-1)\gamma\big)`}
                when={r`The last form is for $K$ Rayleigh branches with MRC, where $\E[1/\beta]=\frac{1}{K-1}$. With $K=1$ the mean is infinite and the rate is zero.`}
              />
              <InversionFigure />
              <P>{r`Inversion costs one antenna's worth of power: $K-1$ in place of $K$. That is everything when $K=1$ and hardly anything when $K$ is large. Real amplifiers have a peak limit, so very deep fades still cause a few outages.`}</P>
              <Derivation
                title={r`Compute $\E[1/\beta]$`}
                steps={[
                  {
                    say: 'Write the integral with the density of the sum.',
                    tex: r`\E\!\left[\frac1\beta\right]=\int_0^\infty\frac{\beta^{K-2}e^{-\beta}}{(K-1)!}\,d\beta`,
                  },
                  {
                    say: r`The integral of $\beta^{K-2}e^{-\beta}$ is $(K-2)!$ for $K\ge2$.`,
                    tex: r`\E\!\left[\frac1\beta\right]=\frac{(K-2)!}{(K-1)!}=\frac1{K-1}`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'hardening',
          title: 'Large arrays: the channel hardens',
          body: (
            <>
              <P>{r`With very many antennas the law of large numbers takes over:`}</P>
              <List
                items={[
                  r`$\frac1K\|\mathbf h\|^2\to1$. The gain stops fading.`,
                  r`$\frac1K\mathbf h_1^H\mathbf h_2\to0$. The channels of two users become orthogonal, so a plain MRC for each one separates them.`,
                ]}
              />
              <HardeningFigure />
              <P>{r`You can spend the array on reliability or on power. Ask for the rate of a single antenna without fading, and the outage is at most $1/K!$. Ask for a power gain of $\sqrt K$ and it is at most $K^{K/2}/K!$, which still vanishes, only more slowly. Ask for the full gain $K$ and about half the packets are lost, however many antennas you add.`}</P>
              <P>{r`For a MIMO link with $K_T$ fixed and independent, zero-mean, unit-energy gains such as Rayleigh, the same law gives $\frac1{K_R}\mathbf H^H\mathbf H\to\mathbf I$ as $K_R$ grows. The singular values become equal relative to their size, so the transmitter can send one stream per antenna without knowing the channel.`}</P>
            </>
          ),
        },
      ]}
    />
  )
}
