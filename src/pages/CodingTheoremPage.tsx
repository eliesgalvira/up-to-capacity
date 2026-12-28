import { Ask, Derivation, Result, Slip } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, P } from '@/components/Tex.tsx'
import {
  BlockErrorFigure,
  ClusterFigure,
  ExponentFigure,
  FanoFigure,
  RepetitionFigure,
} from '@/figures/channels.tsx'

const r = String.raw

export function CodingTheoremPage() {
  return (
    <Lesson
      lead="Repeating each bit lowers errors only by driving the data rate to zero. Shannon proved that at any rate below capacity $C$, longer block codes make the error probability arbitrarily small without sacrificing rate."
      sections={[
        {
          id: 'repetition',
          title: 'Why repetition fails',
          body: (
            <>
              <P>{r`Suppose a BSC flips 10% of bits. Sending each bit 3 times and taking a majority vote fails only if at least 2 copies flip, cutting the error to $3p^2(1-p)+p^3=0.028$. Five copies cut it to 0.0086, but the rate falls to $1/3$, then $1/5$, and approaches zero as error vanishes.`}</P>
              <RepetitionFigure />
              <P>{r`Every point in the shaded region below $C$ is achievable with vanishing error probability, far to the right of the repetition curve.`}</P>
            </>
          ),
        },
        {
          id: 'clusters',
          title: 'Packing output clusters',
          body: (
            <>
              <P>{r`Instead of protecting one bit at a time, encode a block of $N$ symbols. When a specific codeword $\mathbf x$ is sent, channel noise scatters the received block $\mathbf y$ over a cluster of roughly $2^{NH(Y|X)}$ typical outputs, out of roughly $2^{NH(Y)}$ typical received sequences overall. Reliable decoding requires the probability of confusing two clusters to vanish, which bounds the number of distinguishable codewords asymptotically by`}</P>
              <Eq>{r`\frac{2^{NH(Y)}}{2^{NH(Y|X)}}=2^{N\,I(X;Y)}`}</Eq>
              <P>{r`Indexing $2^{NI(X;Y)}$ codewords takes $N\,I(X;Y)$ message bits in $N$ channel uses, or rate $I(X;Y)$ bits/use. Optimizing the input distribution raises that rate to $C$.`}</P>
              <ClusterFigure />
              <Result
                name="Channel coding theorem"
                tex={r`\begin{aligned}R<C&:\ \text{codes exist with } P_e\to0\\ R>C&:\ P_e\text{ stays away from }0\end{aligned}`}
                when={r`As block length $N\to\infty$ on a discrete memoryless channel. Reaching near-zero error close to $C$ requires long blocks.`}
              />
            </>
          ),
        },
        {
          id: 'cliff',
          title: 'The finite-length cliff',
          body: (
            <>
              <P>{r`For short packets, packet error rises gradually around $C$. Increasing the block length sharpens the transition into a step at $R=C$.`}</P>
              <BlockErrorFigure title="Packet error near capacity" />
              <Ask
                question={r`A link operates at 95% of capacity with too many packet errors, and neither rate nor power can change. What fixes it?`}
                options={[
                  {
                    text: 'Use longer codewords.',
                    right: true,
                    reply: r`Below capacity, error probability decays exponentially with block length $N$, trading delay and decoding complexity for reliability.`,
                  },
                  {
                    text: 'Repeat each packet twice.',
                    reply: r`Repeating packets halves the rate, violating the rate requirement.`,
                  },
                  {
                    text: 'Nothing; the channel is too noisy.',
                    reply: r`That applies only above capacity. At 95% of $C$, reliable communication is still possible.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'achievable',
          title: 'Random coding and error exponents',
          body: (
            <>
              <P>{r`Shannon did not construct a specific code. He proved that the average error probability over randomly generated codebooks vanishes for any $R<C$, which guarantees that at least one good codebook exists.`}</P>
              <Derivation
                title="Random coding proof sketch"
                steps={[
                  {
                    say: r`Generate $2^{NR}$ codewords independently from the capacity-achieving distribution $p^*(x)$. Given $\mathbf y$, the decoder looks for the unique codeword satisfying $\frac1N\log_2\frac{p(\mathbf y|\mathbf x)}{p(\mathbf y)}\ge I(X;Y)-\delta$.`,
                  },
                  {
                    say: r`For the transmitted codeword, this sample average converges to $I(X;Y)$, so the probability $\epsilon_N$ that it fails the test goes to 0 by the law of large numbers.`,
                  },
                  {
                    say: r`Any other codeword is independent of $\mathbf y$, so it passes the test by coincidence with probability at most $2^{-N(I(X;Y)-\delta)}$.`,
                  },
                  {
                    say: 'Summing over all $2^{NR}-1$ wrong codewords bounds total error:',
                    tex: r`P_e\le\epsilon_N+2^{-N(I(X;Y)-R-\delta)}`,
                  },
                  {
                    say: r`Whenever $R<I(X;Y)$, choosing $\delta<I(X;Y)-R$ drives both terms to 0 as $N\to\infty$.`,
                  },
                ]}
              />
              <P>{r`A tighter bound gives $P_e\le 2^{-NE(R)}$. The **error exponent** $E(R)$ is positive for all $R<C$ and approaches 0 as $R\to C$, so pushing the last few percent toward capacity demands much longer blocks.`}</P>
              <ExponentFigure />
            </>
          ),
        },
        {
          id: 'converse',
          title: "Fano's inequality and the converse",
          body: (
            <>
              <P>{r`If a decoder guesses $X$ with error probability $P_e$, the remaining uncertainty $H(X|Y)$ is bounded by revealing first whether the guess was wrong (costing $F(P_e)$ bits) and, if wrong, which of the other $N_x-1$ symbols was sent:`}</P>
              <Result
                name="Fano's inequality"
                tex={r`H(X|Y)\le F(P_e)+P_e\log_2(N_x-1)`}
                when={r`Nonzero equivocation forces nonzero error: if $H(X|Y)>0$, then $P_e>0$.`}
              />
              <Derivation
                title="Proof of the converse"
                steps={[
                  {
                    say: r`Encode $L=NR$ uniform message bits $\mathbf U$ into $N$ channel inputs $\mathbf X$, producing outputs $\mathbf Y$ and decoded bits $\mathbf Z$.`,
                  },
                  {
                    say: 'By data processing, encoding and decoding cannot create mutual information:',
                    tex: r`I(\mathbf U;\mathbf Z)\le I(\mathbf X;\mathbf Y)`,
                  },
                  {
                    say: 'Across $N$ uses of a memoryless channel, mutual information is at most $NC$:',
                    tex: r`I(\mathbf X;\mathbf Y)\le NC`,
                  },
                  {
                    say: 'Hence the leftover uncertainty is at least the excess rate:',
                    tex: r`H(\mathbf U|\mathbf Z)=L-I(\mathbf U;\mathbf Z)\ge N(R-C)`,
                  },
                  {
                    say: r`For $R>C$, $H(\mathbf U|\mathbf Z)$ grows linearly with $N$, so Fano's inequality bounds $P_e$ strictly away from zero.`,
                  },
                ]}
              />
              <P>{r`Applying Fano's inequality per bit yields a hard floor on the bit error rate $P_b$ whenever $R>C$: $R\,\big(1-F(P_b)\big)\le C$.`}</P>
              <FanoFigure />
            </>
          ),
        },
        {
          id: 'feedback',
          title: 'Feedback',
          body: (
            <>
              <P>{r`On a BEC with noiseless feedback, the transmitter can simply retransmit every erased bit until it arrives. Each bit takes $1/(1-p)$ channel uses on average, reaching rate $1-p=C$ with no block coding at all.`}</P>
              <P>{r`Feedback can dramatically simplify coding, though it never increases the capacity of a discrete memoryless channel.`}</P>
              <Slip>{r`This holds for memoryless channels. When channel states are correlated or fade over time, feedback lets the transmitter adapt power to channel quality and increase capacity ([lesson 9](/fast-fading#csit)).`}</Slip>
            </>
          ),
        },
      ]}
    />
  )
}
