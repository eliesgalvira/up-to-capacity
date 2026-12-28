import { Ask, Derivation, Result, Slip, Table } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import {
  BandwidthFigure,
  ConstellationFigure,
  EbN0Figure,
  HardDecisionFigure,
} from '@/figures/gaussian.tsx'

const r = String.raw

export function GaussianPage() {
  return (
    <Lesson
      lead="Physical receivers add continuous thermal noise to the signal. The Shannon-Hartley formula gives the exact capacity and shows how power and bandwidth trade off."
      sections={[
        {
          id: 'differential',
          title: 'Differential entropy',
          body: (
            <>
              <P>{r`Quantizing a continuous variable $X$ into bins of width $\Delta$ gives discrete entropy approximately $h(X)+\log_2\frac1\Delta$. As $\Delta\to 0$, $\log_2\frac1\Delta$ diverges, while the density-dependent part defines the **differential entropy**:`}</P>
              <Eq>{r`h(X)=\int f(x)\log_2\frac{1}{f(x)}\,dx`}</Eq>
              <P>{r`In mutual information $I(X;Y)=h(Y)-h(Y|X)$, the $\log_2\frac1\Delta$ terms cancel, so mutual information retains its exact operational meaning in bits.`}</P>
              <List
                items={[
                  r`Translation invariance: $h(X+c)=h(X)$.`,
                  r`Scaling: $h(aX)=h(X)+\log_2|a|$.`,
                  r`Can be negative: a uniform variable on $[0,\frac12]$ has $h=-1$ bit.`,
                ]}
              />
              <Table
                head={['Constraint', 'Max-entropy density', r`$h$`]}
                rows={[
                  [
                    r`variance $\sigma^2$`,
                    'Gaussian',
                    r`$\frac12\log_2(2\pi e\sigma^2)$`,
                  ],
                  [r`support of width $S$`, 'uniform', r`$\log_2 S$`],
                  [r`positive, mean $\mu$`, 'exponential', r`$\log_2(e\mu)$`],
                ]}
              />
              <Derivation
                title="Why the Gaussian maximizes differential entropy at fixed variance"
                steps={[
                  {
                    say: r`Gibbs's inequality holds for densities too. For any density $f$ with variance $\sigma^2$, let $g$ be the Gaussian with the same mean and variance.`,
                    tex: r`h(f)\le\int f(x)\log_2\frac1{g(x)}\,dx`,
                  },
                  {
                    say: r`Because $\log_2(1/g(x))$ is quadratic in $x$, the integral depends on $f$ only through its variance $\sigma^2$.`,
                    tex: r`\begin{aligned}\int f\log_2\frac1g&=\tfrac12\log_2(2\pi\sigma^2)+\frac{\sigma^2}{2\sigma^2}\log_2 e\\&=\tfrac12\log_2(2\pi e\sigma^2)\end{aligned}`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'awgn',
          title: 'Capacity of the AWGN channel',
          body: (
            <>
              <P>{r`Consider $Y=X+W$, where $X$ has average power $\E[X^2]\le P$ and independent noise $W\sim\mathcal N(0,\sigma^2)$. Since $h(Y|X)=h(W)$ is fixed, maximizing $I(X;Y)=h(Y)-h(W)$ means maximizing $h(Y)$ subject to $\mathrm{Var}(Y)\le P+\sigma^2$. A Gaussian input $X\sim\mathcal N(0,P)$ makes $Y$ Gaussian and achieves the maximum.`}</P>
              <Result
                name="AWGN capacity"
                tex={r`C=\tfrac12\log_2\!\left(1+\frac{P}{\sigma^2}\right)\ \text{bits/real use},\qquad C=\log_2(1+\SNR)\ \text{bits/complex use}`}
                when="A complex symbol consists of two real dimensions (I and Q), each with half the power and half the noise, giving the same SNR on both."
              />
              <P>{r`Sphere hardening gives the same formula as an asymptotic heuristic. Over $N$ real uses, noise concentrates on a thin shell of radius $\sqrt{N(\sigma^2+\epsilon)}$ around each codeword, while typical received vectors concentrate near radius $\sqrt{N(P+\sigma^2+\epsilon)}$. Because $N$-dimensional volume scales as $\text{radius}^N$, the ratio of volumes gives the asymptotic count of reliably distinguishable codewords:`}</P>
              <Eq>{r`M\approx\left(\frac{P+\sigma^2}{\sigma^2}\right)^{N/2}\;\Rightarrow\;\frac{\log_2M}{N}=\tfrac12\log_2(1+\SNR)`}</Eq>
              <Slip>{r`Check whether the problem uses real or complex symbols before writing the formula. The factor $\frac12$ applies only to real symbols. From lesson 7 onward, all channels are complex.`}</Slip>
            </>
          ),
        },
        {
          id: 'bandwidth',
          title: 'Power and bandwidth',
          body: (
            <>
              <P>{r`A passband channel of bandwidth $B$ Hz supports $B$ complex symbols per second with noise power $N_0 B$:`}</P>
              <Eq>{r`C=B\log_2\!\left(1+\frac{P}{N_0B}\right)\ \text{bit/s}`}</Eq>
              <P>{r`Increasing $B$ adds degrees of freedom, while also letting in more noise and lowering SNR per symbol. At small $B$ the extra symbols dominate; as $B\to\infty$, capacity levels off at the wideband limit $\frac{P}{N_0\ln 2}$.`}</P>
              <BandwidthFigure />
              <Table
                head={[
                  'Regime',
                  r`$C$ approximation`,
                  '2× power',
                  '2× bandwidth',
                ]}
                rows={[
                  [
                    r`Bandwidth-limited (high SNR)`,
                    r`$B\log_2\frac{P}{N_0B}$`,
                    r`adds $B$ bit/s`,
                    'nearly doubles $C$',
                  ],
                  [
                    r`Power-limited (low SNR)`,
                    r`$\frac{P}{N_0\ln2}$`,
                    'nearly doubles $C$',
                    'minimal gain',
                  ],
                ]}
              />
              <Ask
                question="A sensor link operates at −15 dB SNR. Would doubling the bandwidth or doubling the transmit power roughly double the capacity?"
                options={[
                  {
                    text: 'Doubling the power',
                    right: true,
                    reply: r`At low SNR, $C\approx P/(N_0\ln2)$ is linear in $P$ and nearly independent of $B$.`,
                  },
                  {
                    text: 'Doubling the bandwidth',
                    reply: r`At −15 dB the link is power-limited. Doubling $B$ doubles the symbol rate while halving the SNR per symbol, which nearly cancels.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'energy',
          title: 'Minimum energy per bit',
          body: (
            <>
              <P>{r`With energy per information bit $E_b$, total power at rate $R$ is $P=E_b R$. Writing spectral efficiency as $\eta=R/B$ (b/s/Hz), the condition $R\le C$ becomes:`}</P>
              <Result
                name="Minimum energy per bit"
                tex={r`\EbN\;\ge\;\frac{2^{\eta}-1}{\eta}\;\xrightarrow{\ \eta\to0\ }\;\ln2 = -1.59\ \text{dB}`}
                when={r`At $\eta=1$ b/s/Hz the limit is 0 dB. No reliable transmission at any rate is possible below −1.59 dB.`}
              />
              <EbN0Figure />
            </>
          ),
        },
        {
          id: 'constellations',
          title: 'Discrete constellations and shaping loss',
          body: (
            <>
              <P>{r`Practical transmitters send points from a finite constellation such as QPSK or $M$-QAM, capping the rate at $\log_2 M$ bits/symbol. Even before saturation, a uniform square QAM grid falls behind AWGN capacity because its distribution is uniform rather than Gaussian. For increasingly large uniform square QAM constellations at high spectral efficiency (before saturation), the power gap approaches the **shaping loss**:`}</P>
              <Eq>{r`\frac{\pi e}{6}=1.53\ \text{dB}`}</Eq>
              <P>{r`Stronger error-correcting codes cannot close this gap; probabilistic shaping (sending outer constellation points less often) can.`}</P>
              <ConstellationFigure />
              <P>{r`At low SNR, QPSK tracks Gaussian capacity closely up to about 0 dB. Adaptive links choose the smallest constellation that has not yet saturated at the operating SNR.`}</P>
            </>
          ),
        },
        {
          id: 'hard',
          title: 'Hard vs. soft decisions',
          body: (
            <>
              <P>{r`Sending BPSK ($\pm\sqrt P$) over a real AWGN channel and keeping only the sign of each received sample reduces the channel to a BSC with flip probability $p=Q(\sqrt{\SNR})$ and capacity $1-F(p)$. By data processing, discarding the amplitude always lowers capacity.`}</P>
              <HardDecisionFigure />
              <P>{r`At low SNR, hard sign decisions retain only a fraction $2/\pi\approx 64\%$ of the soft-input capacity, a penalty of roughly 2 dB. Modern decoders therefore pass soft log-likelihood ratios instead of hard bits.`}</P>
            </>
          ),
        },
        {
          id: 'other-noise',
          title: 'Non-Gaussian additive noise',
          body: (
            <>
              <P>{r`Because Gaussian noise has the maximum differential entropy for a given variance $\sigma^2$, any other additive noise of the same variance leaves strictly higher capacity:`}</P>
              <Result
                name="Bounds for non-Gaussian noise"
                tex={r`C_G\;\le\;C\;\le\;C_G+D\big(f_W\,\|\,\mathcal N(0,\sigma^2)\big)`}
                when={r`$C_G=\frac12\log_2(1+P/\sigma^2)$ is the Gaussian capacity for the same noise variance.`}
              />
              <P>{r`Thus $C_G$ is a worst-case lower bound on capacity whenever only the noise variance is known (though achieving it with non-Gaussian noise may require a different decoder).`}</P>
            </>
          ),
        },
      ]}
    />
  )
}
