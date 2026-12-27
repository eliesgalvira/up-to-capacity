import { Ask, Derivation, Result, Slip, Table } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { CloudFigure, DownlinkFigure } from '@/figures/multiuser.tsx'

const r = String.raw

export function DownlinkPage() {
  return (
    <Lesson
      lead="Now the base station talks. One user is next to the mast and another is at the edge of the cell. A single signal can serve both, and serve them better than taking turns."
      sections={[
        {
          id: 'difference',
          title: 'What changes from the uplink',
          body: (
            <>
              <Table
                head={['', 'Uplink', 'Downlink']}
                rows={[
                  ['Power budget', 'one per user', 'one, shared by all'],
                  [
                    'Channel',
                    'each signal has its own gain',
                    'all signals reach a user with the same gain',
                  ],
                  ['Noise', 'one receiver', 'one per user'],
                ]}
              />
              <P>{r`Let $\gamma_1=P|h_1|^2/N_0$ and $\gamma_2=P|h_2|^2/N_0$ be the SNR of each user when it gets all the power, with $\gamma_1>\gamma_2$. User 1 is the strong one.`}</P>
            </>
          ),
        },
        {
          id: 'superposition',
          title: 'Add the signals and let the strong user peel',
          body: (
            <>
              <P>{r`The base station adds two independent codewords, with a share $\alpha$ of the power for the strong user and $1-\alpha$ for the weak one.`}</P>
              <List
                items={[
                  r`The **weak user** decodes its own codeword and treats the other as noise.`,
                  r`The **strong user** first decodes the weak user's codeword, subtracts it, and then reads its own.`,
                ]}
              />
              <Result
                name="Superposition coding with SIC"
                tex={r`R_1=\log_2(1+\alpha\gamma_1),\qquad R_2=\log_2\!\left(1+\frac{(1-\alpha)\gamma_2}{1+\alpha\gamma_2}\right)`}
                when={r`As $\alpha$ goes from 0 to 1 this traces the whole boundary of the downlink region with one transmit antenna.`}
              />
              <Derivation
                title="Why the strong user can always decode the weak one"
                steps={[
                  {
                    say: r`For any user with SNR $\gamma$, the weak user's codeword has this SINR:`,
                    tex: r`\frac{(1-\alpha)\gamma}{1+\alpha\gamma}`,
                  },
                  {
                    say: r`It increases with $\gamma$. A rate that user 2 can decode at $\gamma_2$ is therefore decodable by user 1 at $\gamma_1>\gamma_2$.`,
                  },
                ]}
              />
              <DownlinkFigure />
              <P>{r`Compare the two marks at $\alpha=10\%$, 20 dB and 0 dB. The weak user keeps 86% of its solo rate, and the strong user still gets more than twice what the best FDMA would leave it.`}</P>
              <Slip>{r`In the downlink the decoding order is fixed by the channels. Only the stronger user can cancel. Reversing the roles leaves the weak user trying to decode a codeword that is too fast for it.`}</Slip>
            </>
          ),
        },
        {
          id: 'picture',
          title: 'See it on the constellation',
          body: (
            <>
              <P>{r`Take a QPSK symbol for the weak user and add a small QPSK symbol for the strong one. The result looks like 16-QAM. From far away noise blurs each group of four into one blob, and only the quadrant is readable. Up close the four points separate.`}</P>
              <CloudFigure />
              <P>{r`Digital television uses this as **hierarchical modulation**: a robust basic stream in the quadrant and extra quality in the fine position. The weak user pays a little noise for it.`}</P>
            </>
          ),
        },
        {
          id: 'fair',
          title: 'Splitting the power fairly',
          body: (
            <>
              <P>{r`Give the weak user most of the power. It loses little, because the interference $\alpha\gamma_2$ is small next to its noise, and the strong user has SNR to spare: a small share is enough.`}</P>
              <P>{r`With $K$ users the pattern repeats. Order them by channel. The powers go the other way, most to the weakest. Each user decodes and removes the codewords of everyone weaker, then reads its own with the stronger ones as noise.`}</P>
              <Eq>{r`\gamma_1>\gamma_2>\dots>\gamma_K:\qquad R_k=\log_2\!\left(1+\frac{\alpha_k\gamma_k}{1+\gamma_k\sum_{j<k}\alpha_j}\right)`}</Eq>
              <Ask
                question="Two users have identical channels. How much does superposition gain over FDMA?"
                options={[
                  {
                    text: 'Nothing.',
                    right: true,
                    reply: r`With $\gamma_1=\gamma_2=\gamma$ the rates satisfy $R_1+R_2=\log_2(1+\gamma)$ for every $\alpha$. That is a straight line, which FDMA and time sharing reach as well.`,
                  },
                  {
                    text: 'About 1 b/s/Hz.',
                    reply: r`Set both SNRs to the same value in the figure. The three curves fall on one line.`,
                  },
                ]}
              />
              <P>{r`The gain grows with the difference between users, as in the uplink. FDMA has to give a wide band to the weak user, and the strong user can do nothing in the band it lost.`}</P>
            </>
          ),
        },
      ]}
    />
  )
}
