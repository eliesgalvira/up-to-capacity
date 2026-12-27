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
      lead="Before 1948, engineers thought that fewer errors always cost rate. Shannon showed that below a certain rate they cost only patience."
      sections={[
        {
          id: 'repetition',
          title: 'The obvious cure is too expensive',
          body: (
            <>
              <P>{r`A channel flips 10% of your bits. Send every bit three times and take a majority vote: an error now needs two flips, so $P=3p^2(1-p)+p^3=0.028$. Five copies give 0.0086. The errors fade, and so does the rate, $1/3$, then $1/5$, down to nothing.`}</P>
              <RepetitionFigure />
              <P>{r`The blue area holds every rate below capacity. The theorem says each point of it can be reached with an error as small as you like, far to the right of where repetition gets you.`}</P>
            </>
          ),
        },
        {
          id: 'clusters',
          title: 'Count the clusters',
          body: (
            <>
              <P>{r`Send a long codeword of $N$ symbols many times. The noise makes it arrive as one of about $2^{NH(Y|X)}$ typical words, a cluster around the codeword. Over all codewords, the received words that ever appear number about $2^{NH(Y)}$. If the clusters do not overlap, the receiver never confuses them. How many fit?`}</P>
              <Eq>{r`\frac{2^{NH(Y)}}{2^{NH(Y|X)}}=2^{N\,I(X;Y)}`}</Eq>
              <P>{r`That many codewords carry $N\,I(X;Y)$ bits in $N$ uses, so the rate is $I(X;Y)$ bits per use. Choose the best input and the rate is $C$.`}</P>
              <ClusterFigure />
              <Result
                name="Channel coding theorem"
                tex={r`\begin{aligned}R<C&:\ \text{codes exist with } P_e\to0 \text{ as } N\to\infty\\ R>C&:\ P_e \text{ stays away from } 0 \text{ for every code}\end{aligned}`}
                when="For a discrete memoryless channel. The code may need to be long, and decoding it may be hard."
              />
            </>
          ),
        },
        {
          id: 'cliff',
          title: 'Capacity is a cliff',
          body: (
            <>
              <P>{r`At any finite length the change is gradual. With longer packets it sharpens into a step at $C$.`}</P>
              <BlockErrorFigure title="100 packets at a rate you choose" />
              <Ask
                question={r`You run at 95% of capacity and lose too many packets. You must keep the rate and the power. What helps?`}
                options={[
                  {
                    text: 'Use longer codewords.',
                    right: true,
                    reply: r`Below capacity the error probability falls exponentially with the length. The price is delay and decoder complexity.`,
                  },
                  {
                    text: 'Repeat every packet twice.',
                    reply: r`That halves the rate, which you wanted to keep.`,
                  },
                  {
                    text: 'Nothing, the channel is too noisy.',
                    reply: r`That is true above capacity. At 95% there is still room.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'achievable',
          title: 'Why random codes work',
          body: (
            <>
              <P>{r`Shannon did not build a good code. He showed that the *average* over all codes is good, so at least one of them must be.`}</P>
              <Derivation
                title="The random coding argument"
                steps={[
                  {
                    say: r`Draw $2^{NR}$ codewords at random with the best input distribution. The receiver looks for the only codeword that fits what arrived: $\frac1N\log_2\frac{p(\mathbf y|\mathbf x)}{p(\mathbf y)}\ge I(X;Y)-\delta$. For the right codeword that average settles at $I(X;Y)$.`,
                  },
                  {
                    say: r`The right codeword fails that test with a probability $\epsilon_N$ that goes to 0, by the law of large numbers.`,
                  },
                  {
                    say: r`A wrong codeword is independent of the received word. It passes by accident with probability at most $2^{-N(I(X;Y)-\delta)}$.`,
                  },
                  {
                    say: 'Add both kinds of failure, with one accident for each wrong codeword.',
                    tex: r`P_e\le\epsilon_N+2^{-N(I(X;Y)-R-\delta)}`,
                  },
                  {
                    say: r`If $R<I(X;Y)$, choose $\delta$ smaller than the gap and both terms vanish as $N$ grows. The best input gives $R<C$.`,
                  },
                ]}
              />
              <P>{r`A finer count gives an exact guarantee, $P_e\le2^{-N E(R)}$. The **error exponent** $E(R)$ is positive below capacity and shrinks to zero as you approach it, so the last few percent of rate are paid with very long codewords.`}</P>
              <ExponentFigure />
            </>
          ),
        },
        {
          id: 'converse',
          title: 'Why nothing works above capacity',
          body: (
            <>
              <P>{r`After decoding, the receiver is wrong with probability $P_e$. Whatever doubt remains about the message is bounded: say whether you were wrong, then, if so, which of the others it was.`}</P>
              <Result
                name="Fano's inequality"
                tex={r`H(X|Y)\le F(P_e)+P_e\log_2(N_x-1)`}
                when={r`So leftover equivocation forces errors. If $H(X|Y)>0$, then $P_e>0$.`}
              />
              <Derivation
                title="The converse in four steps"
                steps={[
                  {
                    say: r`Send $L$ equally likely bits $\mathbf U$ in $N$ channel uses, so $H(\mathbf U)=L=NR$. Let $\mathbf Z$ be the decoder output.`,
                  },
                  {
                    say: 'Data processing says that the coder and decoder cannot add information.',
                    tex: r`I(\mathbf U;\mathbf Z)\le I(\mathbf X;\mathbf Y)`,
                  },
                  {
                    say: 'A memoryless channel gives at most the capacity on each use.',
                    tex: r`I(\mathbf X;\mathbf Y)\le NC`,
                  },
                  {
                    say: 'So the doubt left is at least the excess rate.',
                    tex: r`H(\mathbf U|\mathbf Z)=L-I(\mathbf U;\mathbf Z)\ge N(R-C)`,
                  },
                  {
                    say: r`If $R>C$ this grows with $N$, and Fano keeps $P_e$ away from zero.`,
                  },
                ]}
              />
              <P>{r`The same reasoning per bit gives a floor for the bit error rate $P_b$ above capacity: $R\,\big(1-F(P_b)\big)\le C$.`}</P>
              <FanoFigure />
            </>
          ),
        },
        {
          id: 'feedback',
          title: 'Feedback makes it easier',
          body: (
            <>
              <P>{r`On an erasure channel the receiver knows which bits are missing. If it can tell the transmitter, the transmitter just repeats them until they arrive. Each bit takes $1/(1-p)$ uses on average, so the rate is $1-p$, which is exactly the capacity.`}</P>
              <P>{r`So feedback reaches capacity with a trivial scheme and no long code. It does not go past it: for a memoryless channel, $C$ is the same with and without feedback.`}</P>
              <Slip>{r`The statement about feedback needs a memoryless channel. When the channel has memory, or when feedback tells the transmitter about a fading state it can adapt to, the rate can grow. [Lesson 9](/fast-fading#csit) uses that.`}</Slip>
            </>
          ),
        },
      ]}
    />
  )
}
