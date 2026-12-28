import { Ask, Derivation, Result, Slip, Table } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { CloudFigure, DownlinkFigure } from '@/figures/multiuser.tsx'

const r = String.raw

export function DownlinkPage() {
  return (
    <Lesson
      lead="On the downlink, one base station transmits to both a near user and a cell-edge user. Adding their codewords together and letting the near user cancel interference beats orthogonal splitting."
      sections={[
        {
          id: 'difference',
          title: 'Uplink vs. downlink',
          body: (
            <>
              <Table
                head={['', 'Uplink (MAC)', 'Downlink (BC)']}
                rows={[
                  [
                    'Power budget',
                    'separate per user',
                    'one shared total power',
                  ],
                  [
                    'Channel gain',
                    'each user has its own gain',
                    'both streams see the same gain at a given receiver',
                  ],
                  [
                    'Receivers',
                    'one joint receiver',
                    'separate receivers with independent noise',
                  ],
                ]}
              />
              <P>{r`Let $\gamma_1=P|h_1|^2/N_0$ and $\gamma_2=P|h_2|^2/N_0$ denote each user's SNR if it received all base-station power, ordered so $\gamma_1>\gamma_2$ (user 1 is stronger).`}</P>
            </>
          ),
        },
        {
          id: 'superposition',
          title: 'Superposition coding and SIC',
          body: (
            <>
              <P>{r`The base station transmits the sum of two independent codewords, assigning power fraction $\alpha$ to the strong user and $1-\alpha$ to the weak user:`}</P>
              <List
                items={[
                  r`The **weak user** decodes its own codeword directly, treating the strong user's signal as noise.`,
                  r`The **strong user** first decodes the weak user's codeword, subtracts it, and then decodes its own codeword free of interference.`,
                ]}
              />
              <Result
                name="Downlink superposition capacity region"
                tex={r`R_1=\log_2(1+\alpha\gamma_1),\qquad R_2=\log_2\!\left(1+\frac{(1-\alpha)\gamma_2}{1+\alpha\gamma_2}\right)`}
                when={r`Varying $\alpha\in[0,1]$ traces the entire capacity region boundary for a single-antenna Gaussian broadcast channel.`}
              />
              <Derivation
                title="Why the strong user can always decode the weak user's stream"
                steps={[
                  {
                    say: r`At any receiver with full-power SNR $\gamma$, the weak user's codeword has SINR:`,
                    tex: r`\frac{(1-\alpha)\gamma}{1+\alpha\gamma}`,
                  },
                  {
                    say: r`This function increases monotonically with $\gamma$. Any rate decodable by user 2 at $\gamma_2$ is therefore also decodable by user 1 at $\gamma_1>\gamma_2$.`,
                  },
                ]}
              />
              <DownlinkFigure />
              <P>{r`At $\alpha=10\%$ with $\gamma_1=20$ dB and $\gamma_2=0$ dB, the weak user retains 86% of its single-user rate while the strong user gets more than twice the rate best FDMA could give it.`}</P>
              <Slip>{r`On the downlink, the decoding order is dictated by the channel gains. Only the stronger user can cancel the weaker user; reversing the order forces the weaker user to decode a rate designed for a stronger channel.`}</Slip>
            </>
          ),
        },
        {
          id: 'picture',
          title: 'Constellation view',
          body: (
            <>
              <P>{r`Superposing a high-power QPSK symbol for the weak user with a low-power QPSK symbol for the strong user forms a 16-point constellation grouped into four quadrants. At the cell edge, noise blurs each 4-point cluster into a cloud, leaving only the quadrant readable. Near the base station, the four points inside each quadrant remain distinct.`}</P>
              <CloudFigure />
              <P>{r`Broadcast standards use this as **hierarchical modulation**: a robust base layer in the quadrant plus a refinement layer inside it, at a modest noise penalty to the weak receiver.`}</P>
            </>
          ),
        },
        {
          id: 'fair',
          title: 'Power allocation and K users',
          body: (
            <>
              <P>{r`Allocating most power to the weak user barely hurts it (since $\alpha\gamma_2$ is small relative to noise), while even a small fraction $\alpha$ gives the strong user high SNR because $\gamma_1$ is large.`}</P>
              <P>{r`For $K$ users ordered $\gamma_1>\gamma_2>\dots>\gamma_K$, each user decodes and cancels all weaker users' signals, then decodes its own while treating all stronger users' signals as noise:`}</P>
              <Eq>{r`\gamma_1>\gamma_2>\dots>\gamma_K:\qquad R_k=\log_2\!\left(1+\frac{\alpha_k\gamma_k}{1+\gamma_k\sum_{j<k}\alpha_j}\right)`}</Eq>
              <Ask
                question="Two downlink users have identical channel gains ($\gamma_1=\gamma_2$). How much does superposition coding gain over FDMA?"
                options={[
                  {
                    text: 'Zero.',
                    right: true,
                    reply: r`When $\gamma_1=\gamma_2=\gamma$, $R_1+R_2=\log_2(1+\gamma)$ for every $\alpha$, collapsing the boundary to a straight line that FDMA and time sharing match.`,
                  },
                  {
                    text: 'About 1 b/s/Hz.',
                    reply: r`Set both SNRs equal in the figure above: all three curves coincide on one straight line.`,
                  },
                ]}
              />
              <P>{r`Just as in the uplink, superposition coding pays off when users have disparate SNRs. FDMA must allocate a wide bandwidth to the weak user, idling the strong user across that band.`}</P>
            </>
          ),
        },
      ]}
    />
  )
}
