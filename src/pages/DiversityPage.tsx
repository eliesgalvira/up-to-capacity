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
      lead="With one antenna, a single deep fade breaks the link. With $K$ independently fading antennas, an outage occurs only when all $K$ fade at once."
      sections={[
        {
          id: 'sum',
          title: 'Combining independent branches',
          body: (
            <>
              <P>{r`Place $K$ receive antennas far enough apart to fade independently and combine them with MRC. The combined energy $\beta=\sum_{k=1}^K|h_k|^2$ is small only when *every* branch is small.`}</P>
              <P>{r`The sum of $K$ independent unit-mean exponential variables has an Erlang-$K$ density:`}</P>
              <Eq>{r`f(\beta)=\frac{\beta^{K-1}e^{-\beta}}{(K-1)!},\qquad F(\beta)\approx\frac{\beta^K}{K!}\ \text{near } \beta=0`}</Eq>
              <BranchDensityFigure />
              <Result
                name="Outage with K independent branches"
                tex={r`P_{\text{out}}\approx\frac{1}{K!}\left(\frac{2^R-1}{\gamma}\right)^{K}`}
                when={r`MRC over i.i.d. Rayleigh branches at high SNR. The **diversity order** is $K$, giving a high-SNR log-log outage slope of $-K$.`}
              />
              <P>{r`Adding $K$ receive antennas provides two separate gains: **power gain** shifts the outage curve left by $10\log_{10}K$ dB, while **diversity gain** steepens its slope from $-1$ to $-K$.`}</P>
              <DiversityFigure />
            </>
          ),
        },
        {
          id: 'schemes',
          title: 'Diversity schemes',
          body: (
            <>
              <Table
                head={['Scheme', 'Energy', 'Div.', 'Gain', 'Known']}
                rows={[
                  ['Receive MRC', r`$\sum|h_k|^2$`, r`$K$`, r`$K$`, 'CSIR'],
                  [
                    'Selection',
                    r`$\max|h_k|^2$`,
                    r`$K$`,
                    r`$\sum\frac1k$`,
                    'CSIR',
                  ],
                  ['Transmit MRT', r`$\sum|h_k|^2$`, r`$K$`, r`$K$`, 'TX+RX'],
                  [
                    'Alamouti (2 TX)',
                    r`$\frac12\sum|h_k|^2$`,
                    '2',
                    '1',
                    'CSIR',
                  ],
                  ['Repetition (2 TX)', r`$\sum|h_k|^2$`, '2', '2', 'CSIR'],
                ]}
              />
              <P>{r`Transmitting the same symbol from antenna 1 and then antenna 2 achieves the same combined SNR as 2-branch receive MRC, but takes two channel uses per symbol and cuts the rate in half.`}</P>
              <P>{r`Selection combining keeps the full diversity order $K$: its outage is $(1-e^{-x})^K\approx x^K$ with $x=(2^R-1)/\gamma$, which is $K!$ times higher than MRC.`}</P>
              <P>{r`**Transmit diversity without CSIT.** Sending the same symbol simultaneously from two transmit antennas yields effective gain $h_1+h_2$, which is still a single complex Gaussian with diversity order 1. The **Alamouti code** achieves diversity order 2 at full rate by sending two symbols across two time instants:`}</P>
              <Eq>{r`\begin{array}{c|cc} & \text{antenna 1}&\text{antenna 2}\\\hline \text{instant 1}&x_1&x_2\\ \text{instant 2}&x_2^*&-x_1^*\end{array}`}</Eq>
              <Derivation
                title="How the receiver decouples Alamouti symbols"
                steps={[
                  {
                    say: 'Conjugate the second received sample and stack the two observations.',
                    tex: r`\begin{bmatrix}r_1\\r_2^*\end{bmatrix}=\begin{bmatrix}h_1\\-h_2^*\end{bmatrix}x_1+\begin{bmatrix}h_2\\h_1^*\end{bmatrix}x_2+\text{noise}`,
                  },
                  {
                    say: r`The two effective channel columns are orthogonal ($h_1^*h_2-h_2h_1^*=0$), so projecting onto each column cancels the other symbol completely.`,
                  },
                  {
                    say: r`Each symbol receives channel energy $\|\mathbf h\|^2$ at half the transmit power per antenna:`,
                    tex: r`\SNR=\tfrac12\|\mathbf h\|^2\gamma`,
                  },
                ]}
              />
              <Slip>{r`Two-antenna Alamouti matches the diversity slope of 2-antenna receive MRC, but sits 3 dB to the right because the transmitter has no CSIT to beamform toward the receiver.`}</Slip>
            </>
          ),
        },
        {
          id: 'outage-capacity',
          title: 'Impact on outage capacity',
          body: (
            <>
              <P>{r`For small outage probability $\varepsilon$, inverting $P_{\text{out}}(R)\approx\frac{1}{K!}\big(\frac{2^R-1}{\gamma}\big)^K=\varepsilon$ gives:`}</P>
              <Eq>{r`C_\varepsilon\approx\log_2\!\big(1+\gamma\,(K!\,\varepsilon)^{1/K}\big)`}</Eq>
              <P>{r`At $\varepsilon=1\%$, the effective SNR multiplier jumps from $\approx 0.01$ for $K=1$ to $\approx\sqrt{0.02}\approx 0.141$ for $K=2$ (exact inversion gives 0.149). At low SNR, adding a second receive antenna increases outage capacity by roughly a factor of 15.`}</P>
              <Ask
                question={r`At very low SNR and 1% outage, which gives a higher rate: going from 1 to 2 receive antennas, or increasing transmit power by 10× (10 dB)?`}
                options={[
                  {
                    text: 'Adding a second receive antenna',
                    right: true,
                    reply: r`A second antenna multiplies the effective SNR by about 14.8× (14.1× under the small-outage approximation), beating a 10× power increase without extra transmit energy.`,
                  },
                  {
                    text: 'Increasing transmit power by 10×',
                    reply: r`At low SNR, $C_\varepsilon$ scales linearly with $\gamma F_\beta^{-1}(\varepsilon)$. 10× power gives a 10× gain; a second antenna gives roughly a 14.8× gain.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'inversion',
          title: 'Channel inversion',
          body: (
            <>
              <P>{r`With CSIT, the transmitter can scale power by $1/\beta$ to hold the received SNR constant across every fade, eliminating outage altogether and letting the link use a standard AWGN code. The average power budget determines the maintainable SNR:`}</P>
              <Result
                name="Zero-outage capacity (channel inversion)"
                tex={r`C=\log_2\!\left(1+\frac{\gamma}{\E[1/\beta]}\right)=\log_2\!\big(1+(K-1)\gamma\big)`}
                when={r`The second form holds for $K$ i.i.d. Rayleigh branches with MRC, where $\E[1/\beta]=\frac{1}{K-1}$. For $K=1$, $\E[1/\beta]=\infty$ and zero-outage capacity is 0.`}
              />
              <InversionFigure />
              <P>{r`Inversion costs exactly one antenna of array gain ($K-1$ instead of $K$): everything when $K=1$, and negligible when $K$ is large. Practical power amplifiers cap peak transmit power, so extreme deep fades still cause occasional outages.`}</P>
              <Derivation
                title={r`Evaluating $\E[1/\beta]$`}
                steps={[
                  {
                    say: r`Integrate $1/\beta$ against the Erlang-$K$ density.`,
                    tex: r`\E\!\left[\frac1\beta\right]=\int_0^\infty\frac{\beta^{K-2}e^{-\beta}}{(K-1)!}\,d\beta`,
                  },
                  {
                    say: r`For $K\ge2$, $\int_0^\infty\beta^{K-2}e^{-\beta}\,d\beta=(K-2)!$.`,
                    tex: r`\E\!\left[\frac1\beta\right]=\frac{(K-2)!}{(K-1)!}=\frac1{K-1}`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'hardening',
          title: 'Large arrays and channel hardening',
          body: (
            <>
              <P>{r`As the number of antennas $K$ grows, the law of large numbers yields two limits:`}</P>
              <List
                items={[
                  r`**Channel hardening:** $\frac1K\|\mathbf h\|^2\to1$, so fading fluctuations average out.`,
                  r`**Favorable propagation:** $\frac1K\mathbf h_1^H\mathbf h_2\to0$, so independent users' channels become nearly orthogonal and plain MRC separates them.`,
                ]}
              />
              <HardeningFigure />
              <P>{r`A large array trades power gain against reliability. Targeting the single-antenna AWGN rate pushes outage below $1/K!$; targeting a $\sqrt K$ power gain keeps outage below $K^{K/2}/K!$, which still vanishes; targeting the full $K\times$ power gain leaves roughly half of all packets in outage regardless of $K$.`}</P>
              <P>{r`For MIMO with fixed $K_T$ and growing $K_R$ over i.i.d. Rayleigh fading, $\frac1{K_R}\mathbf H^H\mathbf H\to\mathbf I$. All singular values converge to the same relative size, so equal power across transmit antennas approaches capacity even without CSIT.`}</P>
            </>
          ),
        },
      ]}
    />
  )
}
