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
      lead="When a codeword spans many coherence intervals, deep fades average out with good intervals. Rates below the ergodic capacity become reliable, and with CSIT the transmitter can allocate more power to stronger fades."
      sections={[
        {
          id: 'interleaving',
          title: 'Interleaving across fades',
          body: (
            <>
              <P>{r`A deep fade wipes out consecutive symbols. If all of them belong to one codeword, decoding fails. **Interleaving** permutes symbols across multiple codewords before transmission so each fade hits only a few symbols per codeword, which the error-correcting code can repair.`}</P>
              <InterleaverFigure />
              <P>{r`The trade-off is latency: the receiver must wait across several coherence times to reassemble each codeword. Ideal interleaving gives every symbol an independent fade, which is the model used throughout this lesson.`}</P>
              <Derivation
                title="Code design over independent fades"
                steps={[
                  {
                    say: r`Repeating one symbol across $L$ fades achieves diversity order $L$, but reduces spectral efficiency by a factor of $L$.`,
                  },
                  {
                    say: r`Better codes spread different linear combinations across all $L$ fades so any two distinct codewords $\mathbf x_A$ and $\mathbf x_B$ differ in every position. At high SNR, pairwise error probability depends on the product of squared coordinate differences:`,
                    tex: r`\Pr(\mathbf x_A\to\mathbf x_B)\lesssim\frac{4^L}{\gamma^{L}\,\prod_{\ell=1}^{L}|d_\ell|^2},\qquad d_\ell=x_{A,\ell}-x_{B,\ell}`,
                  },
                  {
                    say: r`Rotating a pair of QPSK symbols by a suitable angle achieves diversity $L=2$ with no rate loss. Over fading channels, **product distance** matters more than Euclidean distance.`,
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
              <P>{r`A codeword spanning $L$ independent fades sees an average mutual information of $\frac1L\sum_{\ell=1}^L\log_2(1+\gamma\beta_\ell)$. By the law of large numbers, this concentrates tightly around its mean as $L$ grows: outage vanishes for any rate below the mean and approaches 1 above it.`}</P>
              <AveragingFigure />
              <Result
                name="Ergodic capacity (CSIR only)"
                tex={r`C_{\text{erg}}=\E\big[\log_2(1+\gamma\beta)\big]\;\le\;\log_2\!\big(1+\gamma\,\E[\beta]\big)`}
                when={r`Constant transmit power and fixed rate. By Jensen's inequality on the concave logarithm, fading lowers ergodic capacity relative to AWGN with the same mean SNR.`}
              />
              <P>{r`At low SNR, $\log_2(1+\gamma\beta)\approx\gamma\beta/\ln 2$ is nearly linear, so fading causes almost no loss. At high SNR, the gap approaches $\E[\log_2\beta]=-0.83$ b/s/Hz for Rayleigh fading, equivalent to 2.5 dB of power.`}</P>
              <ErgodicFigure />
              <P>{r`Multiple receive antennas shrink this gap rapidly because the combined energy fluctuates less. For $K\ge 2$ i.i.d. Rayleigh branches:`}</P>
              <Eq>{r`\log_2\!\big(1+(K-1)\gamma\big)\;\le\;C_{\text{erg}}\;\le\;\log_2(1+K\gamma)`}</Eq>
              <Derivation
                title="Proof of the upper and lower bounds"
                steps={[
                  {
                    say: r`Upper bound: $\log_2(1+\gamma\beta)$ is concave in $\beta$, so Jensen gives $\E[\log_2(1+\gamma\beta)]\le\log_2(1+\gamma\E[\beta])=\log_2(1+K\gamma)$.`,
                  },
                  {
                    say: r`Lower bound: write $u=1/\beta$. Since $\log_2(1+\gamma/u)$ is convex in $u$, Jensen reverses and $\E[1/\beta]=\frac{1}{K-1}$.`,
                    tex: r`\E\big[\log_2(1+\tfrac{\gamma}{u})\big]\ge\log_2\!\left(1+\frac{\gamma}{\E[u]}\right),\qquad \E[1/\beta]=\frac1{K-1}`,
                  },
                ]}
              />
              <Ask
                question="A voice call must decode every 5 ms while the coherence time is 50 ms. Is ergodic capacity the right performance metric?"
                options={[
                  {
                    text: 'No. Each codeword sees one fade, so outage capacity governs the link.',
                    right: true,
                    reply: r`Ergodic capacity requires codewords spanning many coherence times. Latency-constrained voice relies on outage capacity, diversity, or power control.`,
                  },
                  {
                    text: 'Yes, because fades average out over the full call.',
                    reply: r`The call averages over time, but individual 5 ms codewords do not. A packet sent during a deep fade is lost before the channel recovers.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'csit',
          title: 'Transmit channel knowledge (CSIT)',
          body: (
            <>
              <P>{r`Independent fading states over time act like parallel channels. When the transmitter knows $\beta$, capacity is maximized by water-filling over time:`}</P>
              <Result
                name="Water-filling over fading states"
                tex={r`P(\beta)=\left(\nu-\frac{N_0}{\beta}\right)^{\!+},\qquad \E\big[P(\beta)\big]=P`}
                when="Allocate more power during strong channel states and stay silent when $\beta\le N_0/\nu$."
              />
              <TwoStateFigure />
              <P>{r`Channel inversion and water-filling push power in opposite directions: inversion boosts weak states to hold a constant rate with minimal delay, while water-filling concentrates power on strong states to maximize average rate.`}</P>
              <Table
                head={['Policy', 'Rate', 'Delay', 'Transmitter needs']}
                rows={[
                  [
                    'Constant power, fixed rate',
                    r`$C_{\text{erg}}$`,
                    'many fades',
                    'none',
                  ],
                  [
                    'Constant power, adaptive rate',
                    r`$C_{\text{erg}}$`,
                    'one fade per code',
                    'CSIT',
                  ],
                  ['Water-filling', 'maximum', 'one fade per code', 'CSIT'],
                  [
                    'Channel inversion',
                    r`$\log_2(1+\gamma/\E[1/\beta])$`,
                    'lowest (fixed rate)',
                    'CSIT',
                  ],
                ]}
              />
              <P>{r`CSIT helps most at low SNR. At high SNR, water-filling and constant power nearly coincide; at low SNR, waiting for channel peaks can beat a non-fading AWGN channel of the same average power.`}</P>
              <TimeWaterFigure />
              <Slip>{r`Adapting only the rate while holding power constant achieves the same ergodic capacity as having no CSIT. Coding becomes shorter and simpler, while the extra capacity comes specifically from power allocation.`}</Slip>
            </>
          ),
        },
        {
          id: 'frequency',
          title: 'Frequency-selective channels and OFDM',
          subsections: [
            { id: 'prefix-overhead', title: 'Cyclic prefix overhead' },
          ],
          body: (
            <>
              <P>{r`OFDM divides a wideband frequency-selective channel into $N$ narrow subcarriers. Prepending a **cyclic prefix** longer than the delay spread turns linear convolution into circular convolution, which the discrete Fourier transform diagonalizes into $N$ parallel flat-fading subcarriers:`}</P>
              <Eq>{r`Y_k=H_kX_k+W_k,\qquad H_k=\sum_\ell h_\ell\,e^{-j2\pi k\ell/N}`}</Eq>
              <P>{r`With CSIT, optimal power allocation is water-filling across subcarriers.`}</P>
              <OfdmFigure />
              <Sub id="prefix-overhead">Cyclic prefix overhead</Sub>
              <P>{r`A cyclic prefix of duration $T_{cp}$ on a useful symbol duration $T_u$ consumes a fraction $T_{cp}/(T_u+T_{cp})$ of transmission time. Increasing $T_u$ shrinks this overhead, but $T_u$ must stay well below $T_c$ so the channel does not drift within a symbol. The operating window $T_d\ll T_u\ll T_c$ exists because the channel is underspread.`}</P>
              <P>{r`Without CSIT, coding across subcarriers spanning many coherence bandwidths averages over frequency in the same way interleaving averages over time.`}</P>
            </>
          ),
        },
      ]}
    />
  )
}
