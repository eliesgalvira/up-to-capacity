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
      lead="Multiple phones transmit simultaneously to one base station over the same band. Even though their signals add at the receive antenna, joint decoding recovers both at full sum capacity."
      sections={[
        {
          id: 'region',
          title: 'The two-user capacity region',
          body: (
            <>
              <P>{r`With two transmitters, capacity is a two-dimensional **capacity region**: the set of all rate pairs $(R_1,R_2)$ simultaneously achievable with vanishing error probability. The region is always convex because time sharing between any two achievable points achieves every point on the segment between them.`}</P>
              <P>{r`Let $S_1=P_1/N_0$ and $S_2=P_2/N_0$ be the received SNRs. Neither user can exceed its single-user capacity, and together they cannot exceed a single transmitter with total received SNR $S_1+S_2$. These three inequalities turn out to be exact:`}</P>
              <Result
                name="Two-user Gaussian uplink capacity region"
                tex={r`\begin{aligned}R_1&\le\log_2(1+S_1)\\R_2&\le\log_2(1+S_2)\\R_1+R_2&\le\log_2(1+S_1+S_2)\end{aligned}`}
                when="Independent users, white Gaussian noise, single receive antenna."
              />
              <UplinkFigure />
              <Result
                name="Maximum equal (symmetric) rate"
                tex={r`C_{\text{sym}}=\min\Big(\log_2(1+S_1),\;\log_2(1+S_2),\;\tfrac12\log_2(1+S_1+S_2)\Big)`}
                when={r`Intersection of the diagonal $R_1=R_2$ with the boundary of the pentagon.`}
              />
              <P>{r`When both users have similar SNR, the sum-rate bound is active and each gets half the sum capacity. When one user is much weaker, its own solo limit binds first: for $S_1=100$ and $S_2=3$, the equal rate caps at $\log_2 4=2$ b/s/Hz even though half the sum capacity is 3.35 b/s/Hz, and user 1 can still increase its rate above 2 without affecting user 2.`}</P>
              <P>{r`At high SNR, interference dominates and the pentagon tightens toward a triangle. At low SNR, noise dominates and the region opens into a rectangle where users barely interfere.`}</P>
            </>
          ),
        },
        {
          id: 'sic',
          title: 'Successive interference cancellation (SIC)',
          body: (
            <>
              <P>{r`Corner B is achieved by **successive interference cancellation (SIC)**: decode user 1 while treating user 2 as Gaussian noise, reconstruct and subtract user 1's signal, then decode user 2 free of interference.`}</P>
              <Eq>{r`R_1=\log_2\!\left(1+\frac{S_1}{1+S_2}\right),\qquad R_2=\log_2(1+S_2)`}</Eq>
              <Derivation
                title="Why SIC corners reach the sum-rate boundary"
                steps={[
                  {
                    say: 'Add the two corner rates.',
                    tex: r`\begin{aligned}R_1+R_2&=\log_2\frac{1+S_1+S_2}{1+S_2}+\log_2(1+S_2)\\&=\log_2(1+S_1+S_2)\end{aligned}`,
                  },
                  {
                    say: r`The sum hits $\log_2(1+S_1+S_2)$ exactly. Reversing the decoding order gives corner A on the same sum-rate edge.`,
                  },
                ]}
              />
              <P>{r`With $K$ users, every subset has a sum-rate bound and the $K!$ decoding orders produce the $K!$ corner points. All corners achieve the same sum rate; they differ in who absorbs the interference.`}</P>
              <SicOrderFigure />
              <Result
                name="Fair SIC decoding order"
                tex={r`\text{strongest received signal first, weakest last}`}
                when="Strong users tolerate interference from weak ones, while the weakest user is decoded last at its full single-user rate."
              />
              <Slip>{r`The user decoded *first* suffers interference from everyone else. Being decoded *last* is the advantage, because all prior signals have been subtracted.`}</Slip>
            </>
          ),
        },
        {
          id: 'edge',
          title: 'Operating between corner points',
          body: (
            <>
              <P>{r`Every point along segment AB achieves maximum sum rate. Two methods reach interior points:`}</P>
              <List
                items={[
                  r`**Time sharing:** alternate between decoding orders A and B in the desired time ratio.`,
                  r`**Rate splitting:** user 1 splits its power into two independent codewords (shares $\theta$ and $1-\theta$). The receiver decodes layer 1, then user 2, then layer 2, sweeping continuously along AB with no time switching.`,
                ]}
              />
              <Eq>{r`\begin{aligned}R_{11}&=\log_2\!\Big(1+\tfrac{\theta S_1}{1+(1-\theta)S_1+S_2}\Big)\\ R_2&=\log_2\!\Big(1+\tfrac{S_2}{1+(1-\theta)S_1}\Big)\\ R_{12}&=\log_2\!\big(1+(1-\theta)S_1\big)\\ R_1&=R_{11}+R_{12}\end{aligned}`}</Eq>
              <Ask
                question={r`In rate splitting, which corner point does $\theta=1$ produce?`}
                options={[
                  {
                    text: 'Corner B: user 1 is decoded first and user 2 sees no interference.',
                    right: true,
                    reply: r`At $\theta=1$, all of user 1's power sits in layer 1, decoded before user 2.`,
                  },
                  {
                    text: 'Corner A: user 2 is decoded first.',
                    reply: r`Corner A corresponds to $\theta=0$, placing all of user 1's power in layer 2 after user 2.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'orthogonal',
          title: 'Orthogonal access (FDMA)',
          body: (
            <>
              <P>{r`Under FDMA, user 1 gets bandwidth fraction $a$ and concentrates all its power inside it, boosting its in-band SNR to $S_1/a$:`}</P>
              <Eq>{r`R_1=a\log_2\!\left(1+\frac{S_1}{a}\right),\qquad R_2=(1-a)\log_2\!\left(1+\frac{S_2}{1-a}\right)`}</Eq>
              <P>{r`The FDMA curve lies inside the capacity region and touches the sum-rate edge at a single point, where both users have equal in-band SNR:`}</P>
              <Result
                name="Optimal FDMA bandwidth split"
                tex={r`a=\frac{S_1}{S_1+S_2}`}
                when="Bandwidth must be proportional to received power to match sum capacity."
              />
              <P>{r`For equal-SNR users, $a=\frac12$ is both fair and sum-optimal. When user 1 is 20 dB stronger than user 2, sum-optimal FDMA gives user 1 99% of the band and starves user 2. SIC gains the most when received powers are asymmetric.`}</P>
            </>
          ),
        },
        {
          id: 'cdma',
          title: 'Treating interference as noise (CDMA)',
          body: (
            <>
              <P>{r`If all users share the band and the receiver decodes each user while treating all others as noise, a strong nearby signal drowns out a weak distant one (the **near-far problem**), forcing tight power control. Even with equal received powers $P$, the sum rate saturates as $K\to\infty$:`}</P>
              <Eq>{r`K\log_2\!\left(1+\frac{P}{N_0+(K-1)P}\right)\;\xrightarrow{K\to\infty}\;\log_2e\qquad(\approx1.44\ \text{b/s/Hz})`}</Eq>
              <CdmaFigure />
              <P>{r`With SIC, the sum rate $\log_2(1+KP/N_0)$ grows logarithmically with $K$. Treating interference as noise instead causes the sum rate to converge to $\log_2 e\approx 1.44$ b/s/Hz as $K\to\infty$, even though small finite $K$ can briefly exceed it at high per-user SNR.`}</P>
            </>
          ),
        },
      ]}
    />
  )
}
