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
      lead="Real receivers add thermal noise to a voltage. One short formula says how many bits get through, and what extra power or extra bandwidth would add."
      sections={[
        {
          id: 'differential',
          title: 'Entropy of a continuous variable',
          body: (
            <>
              <P>{r`Round a continuous $X$ to steps of width $\Delta$ and its entropy is about $h(X)+\log\frac1\Delta$. The second term grows without limit as the steps shrink, since a real number holds infinitely many digits. The part that depends on the density is the **differential entropy**:`}</P>
              <Eq>{r`h(X)=\int f(x)\log\frac{1}{f(x)}\,dx`}</Eq>
              <P>{r`When you subtract two of them the $\log\frac1\Delta$ terms cancel, so $I(X;Y)=h(Y)-h(Y|X)$ keeps its meaning and its unit.`}</P>
              <List
                items={[
                  r`Shifting changes nothing: $h(X+c)=h(X)$.`,
                  r`Scaling adds: $h(aX)=h(X)+\log|a|$.`,
                  r`It can be negative. A uniform variable on an interval of width $\frac12$ has $h=-1$ bit.`,
                ]}
              />
              <Table
                head={['Constraint', 'Density with the most entropy', r`$h$`]}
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
                title="Why the Gaussian wins at fixed variance"
                steps={[
                  {
                    say: r`Gibbs works for densities too. Take any $f$ with variance $\sigma^2$ and let $g$ be the Gaussian with the same mean and variance.`,
                    tex: r`h(f)\le\int f(x)\log\frac1{g(x)}\,dx`,
                  },
                  {
                    say: r`The logarithm of a Gaussian is a parabola, so the integral depends on $f$ only through its variance.`,
                    tex: r`\begin{aligned}\int f\log\frac1g&=\tfrac12\log(2\pi\sigma^2)+\frac{\sigma^2}{2\sigma^2}\log e\\&=\tfrac12\log(2\pi e\sigma^2)\end{aligned}`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'awgn',
          title: 'Capacity with Gaussian noise',
          body: (
            <>
              <P>{r`The channel is $Y=X+W$ with noise of variance $\sigma^2$ and transmit power $P$. The noise does not care what you send, so $h(Y|X)=h(W)$ and only $h(Y)$ is left to maximise. $Y$ has power $P+\sigma^2$, and at a fixed power the Gaussian has the most entropy. You get it by sending a Gaussian $X$.`}</P>
              <Result
                name="Capacity of the Gaussian channel"
                tex={r`C=\tfrac12\log_2\!\left(1+\frac{P}{\sigma^2}\right)\ \text{bits per real use},\qquad C=\log_2(1+\SNR)\ \text{bits per complex use}`}
                when="A complex symbol is two real uses, each with half the power and half the noise, so the SNR is the same on both."
              />
              <P>{r`The geometry agrees. Noise vectors fill a ball of radius $\sqrt{N\sigma^2}$ around each codeword, and received vectors live in a ball of radius $\sqrt{N(P+\sigma^2)}$. The ratio of volumes counts the codewords that fit:`}</P>
              <Eq>{r`M\approx\left(\frac{P+\sigma^2}{\sigma^2}\right)^{N/2}\;\Rightarrow\;\frac{\log_2M}{N}=\tfrac12\log_2(1+\SNR)`}</Eq>
              <Slip>{r`Decide first whether the problem uses real or complex symbols. The factor $\frac12$ belongs to real ones only. From lesson 7 on, everything is complex.`}</Slip>
            </>
          ),
        },
        {
          id: 'bandwidth',
          title: 'Power and bandwidth',
          body: (
            <>
              <P>{r`A band of $B$ hertz carries $B$ complex symbols per second, and lets in noise power $N_0B$:`}</P>
              <Eq>{r`C=B\log_2\!\left(1+\frac{P}{N_0B}\right)\ \text{bit/s}`}</Eq>
              <P>{r`Bandwidth appears twice. More of it gives more symbols, but each one is noisier. At first the symbols win. Later the capacity saturates at $\frac{P}{N_0\ln2}$.`}</P>
              <BandwidthFigure />
              <Table
                head={[
                  'Regime',
                  r`$C$ is close to`,
                  'Doubling the power',
                  'Doubling the band',
                ]}
                rows={[
                  [
                    r`high SNR, short of bandwidth`,
                    r`$B\log_2\frac{P}{N_0B}$`,
                    r`adds $B$ bit/s`,
                    'nearly doubles the rate',
                  ],
                  [
                    r`low SNR, short of power`,
                    r`$\frac{P}{N_0\ln2}$`,
                    'nearly doubles the rate',
                    'changes little',
                  ],
                ]}
              />
              <Ask
                question="A sensor link runs at an SNR of −15 dB. The regulator offers twice the band, or you can buy an amplifier with twice the power. Which one roughly doubles the rate?"
                options={[
                  {
                    text: 'The amplifier',
                    right: true,
                    reply: r`At low SNR $C\approx P/(N_0\ln2)$, so the rate follows the power and hardly notices the band.`,
                  },
                  {
                    text: 'The band',
                    reply: r`At −15 dB the noise already dominates each symbol. Twice the band halves the SNR of each one, and the two effects nearly cancel.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'energy',
          title: 'The cheapest possible bit',
          body: (
            <>
              <P>{r`Let $E_b$ be the energy per information bit. At rate $R$ the power is $P=E_bR$. With $\eta=R/B$ in b/s/Hz, the condition $R<C$ becomes`}</P>
              <Result
                name="Minimum energy per bit"
                tex={r`\EbN\;\ge\;\frac{2^{\eta}-1}{\eta}\;\xrightarrow{\ \eta\to0\ }\;\ln2 = -1.59\ \text{dB}`}
                when={r`At $\eta=1$ the limit is exactly 0 dB. No system at any rate works below −1.59 dB.`}
              />
              <EbN0Figure />
            </>
          ),
        },
        {
          id: 'constellations',
          title: 'What real constellations lose',
          body: (
            <>
              <P>{r`Transmitters send points from a finite set. With $M$ points the rate can never pass $\log_2M$, however strong the signal. Before it saturates, a square grid with equally likely points still falls behind capacity, because capacity needs a Gaussian input and a uniform square is not one. At high rates the gap in power tends to`}</P>
              <Eq>{r`\frac{\pi e}{6}=1.53\ \text{dB}`}</Eq>
              <P>{r`and is called the **shaping loss**. Stronger codes cannot recover it. Sending the outer points less often can.`}</P>
              <ConstellationFigure />
              <P>{r`At low SNR the smallest constellation is already good enough: QPSK follows capacity closely up to about 0 dB. A practical link picks the constellation whose curve is still climbing at the current SNR and lets the code do the rest.`}</P>
            </>
          ),
        },
        {
          id: 'hard',
          title: 'Do not decide too early',
          body: (
            <>
              <P>{r`Send $\pm\sqrt P$ on a real channel and keep only the sign of what arrives. The channel becomes a BSC with $p=Q(\sqrt{\SNR})$, and its capacity is $1-F(p)$. By data processing that can only be lower than what the raw samples offer.`}</P>
              <HardDecisionFigure />
              <P>{r`At low SNR the sign keeps a share $2/\pi\approx64\%$ of the rate, which costs about 2 dB. This is why modern decoders work with soft values.`}</P>
            </>
          ),
        },
        {
          id: 'other-noise',
          title: 'Gaussian noise is the worst kind',
          body: (
            <>
              <P>{r`Suppose the noise has variance $\sigma^2$ but another density. Gaussian noise has the most entropy at that variance, so any other noise leaves more room:`}</P>
              <Result
                name="Bounds for non-Gaussian additive noise"
                tex={r`C_G\;\le\;C\;\le\;C_G+D\big(f_W\,\|\,\mathcal N(0,\sigma^2)\big)`}
                when={r`$C_G=\frac12\log_2(1+P/\sigma^2)$ is the Gaussian formula with the same variance.`}
              />
              <P>{r`If you only know the noise power, the Gaussian formula is therefore a safe estimate of the capacity. It does not promise the same error rate for a receiver built for Gaussian noise.`}</P>
            </>
          ),
        },
      ]}
    />
  )
}
