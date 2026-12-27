import {
  Ask,
  Derivation,
  Result,
  Slip,
  Sub,
  Table,
} from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, P } from '@/components/Tex.tsx'
import {
  AveragingFigure,
  ErgodicFigure,
  InterleaverFigure,
  OfdmFigure,
  TimeWaterFigure,
  TwoStateFigure,
} from '@/figures/fast-fading.tsx'

const r = String.raw

export function FastFadingPage() {
  return (
    <Lesson
      lead="Make the codeword long enough to live through many fades, and the bad moments are paid for by the good ones."
      sections={[
        {
          id: 'interleaving',
          title: 'Spread the damage',
          body: (
            <>
              <P>{r`A fade destroys neighbouring symbols. If they all belong to one codeword, it is lost. **Interleaving** sends symbols of different codewords in turn, so each one loses a little and its code can repair it.`}</P>
              <InterleaverFigure />
              <P>{r`The price is delay: the receiver must wait for several coherence times before it can decode. With perfect interleaving every symbol sees its own independent fade, and that is the model for the rest of the lesson.`}</P>
              <Derivation
                title="What a good code looks like here"
                steps={[
                  {
                    say: r`Repeating one symbol over $L$ fades gives diversity $L$ but wastes the degrees of freedom: 1 symbol in $L$ uses.`,
                  },
                  {
                    say: r`A better code sends different combinations in each fade, so that any two codewords $\mathbf x_A$ and $\mathbf x_B$ differ in all $L$ positions. At high SNR the chance of confusing them is governed by the product of their differences.`,
                    tex: r`\Pr(\mathbf x_A\to\mathbf x_B)\lesssim\frac{4^L}{\gamma^{L}\,\prod_{\ell=1}^{L}|d_\ell|^2},\qquad d_\ell=x_{A,\ell}-x_{B,\ell}`,
                  },
                  {
                    say: r`Two QPSK symbols rotated together by a well-chosen angle do this for $L=2$ without losing rate. In fading, the **product distance** matters more than the Euclidean distance.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'ergodic',
          title: 'Ergodic capacity',
          body: (
            <>
              <P>{r`A codeword over $L$ fades can carry $\frac1L\sum_\ell\log_2(1+\gamma\beta_\ell)$ bits per use. That is an average, so it settles as $L$ grows. Below its mean the outage disappears. Above it the outage becomes certain.`}</P>
              <AveragingFigure />
              <Result
                name="Ergodic capacity without channel knowledge at the transmitter"
                tex={r`C_{\text{erg}}=\E\big[\log_2(1+\gamma\beta)\big]\;\le\;\log_2\!\big(1+\gamma\,\E[\beta]\big)`}
                when={r`Constant power and a constant rate. Jensen's inequality says that fading can only hurt here.`}
              />
              <P>{r`How much it hurts depends on the SNR. At low SNR the logarithm is nearly a straight line and nothing is lost. At high SNR the loss is $\E[\log_2\beta]$, which is $-0.83$ bits for Rayleigh, or 2.5 dB of power.`}</P>
              <ErgodicFigure />
              <P>{r`Receive antennas remove the loss quickly, because the sum of energies fluctuates less. In Rayleigh fading with $K\ge2$:`}</P>
              <Eq>{r`\log_2\!\big(1+(K-1)\gamma\big)\;\le\;C_{\text{erg}}\;\le\;\log_2(1+K\gamma)`}</Eq>
              <Derivation
                title="Both sides of the sandwich"
                steps={[
                  {
                    say: r`Upper side: $\log_2(1+\gamma\beta)$ is concave in $\beta$ and $\E[\beta]=K$.`,
                  },
                  {
                    say: r`Lower side: write the same function with $u=1/\beta$. The function $\log_2(1+\gamma/u)$ is convex in $u$, so Jensen turns around.`,
                    tex: r`\E\big[\log_2(1+\tfrac{\gamma}{u})\big]\ge\log_2\!\left(1+\frac{\gamma}{\E[u]}\right),\qquad \E[1/\beta]=\frac1{K-1}`,
                  },
                ]}
              />
              <Ask
                question="A voice call has to be decoded every 5 ms and the coherence time is 50 ms. Is the ergodic capacity the right target?"
                options={[
                  {
                    text: 'No. Each codeword sees a single fade, so outage is what counts.',
                    right: true,
                    reply: r`Ergodic capacity needs codewords that last for many coherence times. Voice cannot wait that long. Use outage capacity and diversity, or adapt the power.`,
                  },
                  {
                    text: 'Yes, over a long call the fades average out.',
                    reply: r`The call averages, but each codeword does not. A packet sent during a deep fade is lost whatever happens a second later.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'csit',
          title: 'When the transmitter knows the channel',
          body: (
            <>
              <P>{r`Moments in time are parallel channels, so the best use of power is water-filling again, now along time:`}</P>
              <Result
                name="Water-filling over fading states"
                tex={r`P(\beta)=\left(\nu-\frac{N_0}{\beta}\right)^{\!+},\qquad \E\big[P(\beta)\big]=P`}
                when="Spend more when the channel is good and stay silent when it is very bad."
              />
              <TwoStateFigure />
              <P>{r`Inversion and water-filling are opposites. Inversion pours power into the bad moments and keeps the rate constant. Water-filling saves power for the good moments and lets the rate vary.`}</P>
              <Table
                head={['Policy', 'Rate', 'Delay', 'Transmitter needs']}
                rows={[
                  ['Equal power', r`$C_{\text{erg}}$`, 'many fades', 'nothing'],
                  [
                    'Equal power, rate adapted',
                    r`$C_{\text{erg}}$`,
                    'short codes, one per state',
                    'channel state',
                  ],
                  [
                    'Water-filling',
                    'the highest',
                    'short codes, one per state',
                    'channel state',
                  ],
                  [
                    'Inversion',
                    r`$\log_2(1+\gamma/\E[1/\beta])$`,
                    'the shortest',
                    'channel state',
                  ],
                ]}
              />
              <P>{r`Knowing the channel is worth most when power is scarce. At high SNR water-filling and equal power almost coincide. At low SNR, waiting for the peaks beats even a channel that never fades.`}</P>
              <TimeWaterFigure />
              <Slip>{r`Knowing the channel and changing only the rate gives the same ergodic capacity as not knowing it. The coding gets simpler. The extra rate comes from moving power.`}</Slip>
            </>
          ),
        },
        {
          id: 'frequency',
          title: 'Frequency-selective channels and OFDM',
          body: (
            <>
              <P>{r`OFDM cuts a wide band into narrow subcarriers. A **cyclic prefix** longer than the delay spread makes the channel act as a circular convolution, and the discrete Fourier transform turns that into one complex gain per subcarrier:`}</P>
              <Eq>{r`Y_k=H_kX_k+W_k,\qquad H_k=\sum_\ell h_\ell\,e^{-j2\pi k\ell/N}`}</Eq>
              <P>{r`Parallel channels once more, and the answer is water-filling over frequency.`}</P>
              <OfdmFigure />
              <Sub>What the prefix costs</Sub>
              <P>{r`A prefix of $T_{cp}$ on symbols of useful length $T_u$ wastes a share $T_{cp}/(T_u+T_{cp})$ of the time. Longer symbols dilute it, but they must stay short compared with the coherence time. The design window is $T_d\ll T_u\ll T_c$, which exists because the channel is underspread.`}</P>
              <P>{r`If the transmitter knows nothing, code across subcarriers. A codeword over many coherence bandwidths averages over frequency exactly as a long one averages over time.`}</P>
            </>
          ),
        },
      ]}
    />
  )
}
