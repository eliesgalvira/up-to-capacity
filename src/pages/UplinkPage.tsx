import { Ask, Derivation, Result, Slip } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import {
  CdmaFigure,
  SicOrderFigure,
  UplinkFigure,
} from '@/figures/multiuser.tsx'

const r = String.raw

export function UplinkPage() {
  return (
    <Lesson
      lead="Two phones talk to one base station at the same time, on the same frequency. The signals pile up in one antenna, and both can still be read."
      sections={[
        {
          id: 'region',
          title: 'From one number to a region',
          body: (
            <>
              <P>{r`With several users a single capacity is not enough. A pair $(R_1,R_2)$ is **achievable** if both users can be decoded with vanishing error. All such pairs form the **capacity region**. It is always convex: if two operating points work, you can use one of them part of the time and the other for the rest.`}</P>
              <P>{r`Let $S_1=P_1/N_0$ and $S_2=P_2/N_0$ be the received SNRs. Three limits are obvious. Neither user can beat the rate it would have alone, and the two together cannot beat one transmitter with the total power.`}</P>
              <Result
                name="Uplink capacity region for two users"
                tex={r`\begin{aligned}R_1&\le\log_2(1+S_1)\\R_2&\le\log_2(1+S_2)\\R_1+R_2&\le\log_2(1+S_1+S_2)\end{aligned}`}
                when="Independent users, Gaussian noise, one receive antenna. All three limits can be met."
              />
              <UplinkFigure />
              <Result
                name="Largest equal rate for two users"
                tex={r`C_{\text{sym}}=\min\Big(\log_2(1+S_1),\;\log_2(1+S_2),\;\tfrac12\log_2(1+S_1+S_2)\Big)`}
                when={r`Follow the line $R_1=R_2$ until it leaves the region.`}
              />
              <P>{r`Users of similar strength leave through the sum edge, and each gets half of the largest sum. If one user is much weaker, its own limit comes first. With $S_1=100$ and $S_2=3$ both can have $\log_2 4=2$ b/s/Hz, although half of the sum is 3.35. The strong user can still go faster than 2 without hurting the weak one.`}</P>
              <P>{r`Raise both SNRs and the pentagon closes into a triangle: interference dominates and the users really compete. Lower them and it opens into a rectangle: noise dominates and nobody notices the other.`}</P>
            </>
          ),
        },
        {
          id: 'sic',
          title: 'Decode, subtract, decode again',
          body: (
            <>
              <P>{r`Corner B comes from a simple receiver, **successive interference cancellation** (SIC). Decode user 1 while treating user 2 as noise. Rebuild the signal of user 1, subtract it, and decode user 2 on a clean channel.`}</P>
              <Eq>{r`R_1=\log_2\!\left(1+\frac{S_1}{1+S_2}\right),\qquad R_2=\log_2(1+S_2)`}</Eq>
              <Derivation
                title="Check that nothing is wasted"
                steps={[
                  {
                    say: 'Add the two rates.',
                    tex: r`\begin{aligned}R_1+R_2&=\log_2\frac{1+S_1+S_2}{1+S_2}+\log_2(1+S_2)\\&=\log_2(1+S_1+S_2)\end{aligned}`,
                  },
                  {
                    say: 'The sum meets the limit exactly, so the corner lies on the edge. The other order gives the other corner.',
                  },
                ]}
              />
              <P>{r`With $K$ users there is one limit for each group of users and $K!$ decoding orders, one per corner. They all have the same sum rate. They differ in who pays for the interference.`}</P>
              <SicOrderFigure />
              <Result
                name="Fair decoding order"
                tex={r`\text{strongest received signal first, weakest last}`}
                when="The strong user can afford the interference of the weak ones. The weak user is decoded clean and keeps its full solo rate."
              />
              <Slip>{r`The user decoded *first* suffers. Being decoded last is the privilege, since all the interference is gone by then.`}</Slip>
            </>
          ),
        },
        {
          id: 'edge',
          title: 'Reach the points between the corners',
          body: (
            <>
              <P>{r`Every point on the edge AB has the largest sum rate. Two ways to get between the corners:`}</P>
              <List
                items={[
                  r`**Time sharing.** Alternate between the two decoding orders. Users and base station must switch in step.`,
                  r`**Rate splitting.** User 1 splits its power into two layers with separate codes. The base station decodes layer 1, then user 2, then layer 2. The split moves the point along the edge, with no switching.`,
                ]}
              />
              <Eq>{r`\begin{aligned}R_{11}&=\log_2\!\Big(1+\tfrac{\theta S_1}{1+(1-\theta)S_1+S_2}\Big)\\ R_2&=\log_2\!\Big(1+\tfrac{S_2}{1+(1-\theta)S_1}\Big)\\ R_{12}&=\log_2\!\big(1+(1-\theta)S_1\big)\\ R_1&=R_{11}+R_{12}\end{aligned}`}</Eq>
              <Ask
                question={r`With rate splitting, what does $\theta=1$ do?`}
                options={[
                  {
                    text: 'It gives corner B: user 1 is decoded first and user 2 is clean.',
                    right: true,
                    reply: r`All of user 1 sits in the layer decoded first, so user 2 sees no interference.`,
                  },
                  {
                    text: 'It gives corner A: user 2 is decoded first.',
                    reply: r`That is $\theta=0$, when all of user 1 is in the last layer.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'orthogonal',
          title: 'What FDMA gives up',
          body: (
            <>
              <P>{r`In FDMA user 1 gets a share $a$ of the band and puts all its power there, so its SNR inside that band is $S_1/a$:`}</P>
              <Eq>{r`R_1=a\log_2\!\left(1+\frac{S_1}{a}\right),\qquad R_2=(1-a)\log_2\!\left(1+\frac{S_2}{1-a}\right)`}</Eq>
              <P>{r`The dashed curve in the figure above touches the edge at exactly one point, where both users have the same SNR in their bands:`}</P>
              <Result
                name="FDMA is optimal at one point"
                tex={r`a=\frac{S_1}{S_1+S_2}`}
                when="The band must be shared in proportion to received power."
              />
              <P>{r`If the users are equally strong, that point is the fair one, and FDMA is as good as anything. If one is 20 dB stronger, it takes 99% of the band and leaves the other with almost nothing. SIC pays off when the users are very different.`}</P>
            </>
          ),
        },
        {
          id: 'cdma',
          title: 'Treating the others as noise',
          body: (
            <>
              <P>{r`Classic CDMA lets everyone share the band and skips the subtraction. A strong user nearby then drowns a weak one far away, the **near-far problem**, so phones close to the base station have to turn their power down. Even with equal received powers $P$, the sum rate stops growing and tends to a fixed value:`}</P>
              <Eq>{r`K\log_2\!\left(1+\frac{P}{N_0+(K-1)P}\right)\;\xrightarrow{K\to\infty}\;\log_2e\qquad(\approx1.44\ \text{b/s/Hz})`}</Eq>
              <CdmaFigure />
              <P>{r`With cancellation the sum is $\log_2(1+KP/N_0)$, which keeps growing. The limit comes from the receiver, and the shared band is not to blame.`}</P>
            </>
          ),
        },
      ]}
    />
  )
}
