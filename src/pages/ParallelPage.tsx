import { Ask, Derivation, Result, Slip } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import {
  DegreesFigure,
  MimoFigure,
  WaterfillFigure,
} from '@/figures/parallel.tsx'

const r = String.raw

export function ParallelPage() {
  return (
    <Lesson
      lead="Subcarriers, antennas and moments in time all turn a link into several channels side by side. One budget of power has to be shared among them."
      sections={[
        {
          id: 'sum',
          title: 'Independent channels add',
          body: (
            <>
              <P>{r`Take $K$ complex channels $Y_i=h_iX_i+W_i$ with independent noises. The best inputs are independent Gaussians, and the rates add up:`}</P>
              <Eq>{r`C=\sum_{i=1}^K\log_2(1+g_iP_i),\qquad g_i=\frac{|h_i|^2}{N_0},\qquad \sum_iP_i\le P`}</Eq>
              <P>{r`If all gains are equal the best split is equal, and the rate is $K\log_2(1+\SNR/K)$. It grows with $K$ because each new channel starts at the steep end of the logarithm. $K$ plays the part that bandwidth played in [lesson 5](/gaussian#bandwidth), and both are called **degrees of freedom**.`}</P>
              <DegreesFigure />
            </>
          ),
        },
        {
          id: 'water',
          title: 'Unequal channels: pour water',
          body: (
            <>
              <P>{r`Draw each channel as a column whose floor is $1/g_i$: good channels have low floors. Pour the power in as if it were water. It fills the deepest places first and settles at a common level $\nu$.`}</P>
              <Result
                name="Water-filling"
                tex={r`P_i=\left(\nu-\frac1{g_i}\right)^{\!+},\qquad \sum_iP_i=P`}
                when={r`$(x)^+$ means $\max(x,0)$. Channels whose floor is above $\nu$ get nothing.`}
              />
              <WaterfillFigure />
              <P>{r`The curves tell you when the effort is worth it. With plenty of power, equal shares are nearly perfect. With very little, putting everything on the best channel is nearly perfect.`}</P>
              <Derivation
                title="Where the common level comes from"
                steps={[
                  {
                    say: r`Move a little power from channel $i$ to channel $j$. The rate stops improving when both offer the same slope.`,
                    tex: r`\frac{\partial}{\partial P_i}\log_2(1+g_iP_i)=\frac{1}{\ln2}\cdot\frac{1}{1/g_i+P_i}`,
                  },
                  {
                    say: r`Equal slopes mean equal $1/g_i+P_i$ on every channel in use. Call that value $\nu$.`,
                  },
                  {
                    say: r`A channel with $1/g_i>\nu$ has a smaller slope even at zero power, so it stays empty.`,
                  },
                ]}
              />
              <P>{r`**By hand.** Sort the floors from low to high. Assume the best $k$ channels are in use and compute`}</P>
              <Eq>{r`\nu=\frac1k\Big(P+\sum_{i=1}^{k}\frac1{g_i}\Big)`}</Eq>
              <P>{r`Start with $k=K$. If the level is below the highest floor in the group, drop that channel and compute again.`}</P>
              <P>{r`Example with floors 1, 2 and 5 and $P=3$. All three: $\nu=11/3=3.67<5$, so channel 3 goes. Two: $\nu=(3+3)/2=3$, above both floors. The powers are 2, 1 and 0.`}</P>
              <Slip>{r`Water-filling gives more power to the *better* channels. Compensating the weak ones is a different policy, [channel inversion](/diversity#inversion), with a different purpose.`}</Slip>
            </>
          ),
        },
        {
          id: 'svd',
          title: 'Antennas make parallel channels',
          body: (
            <>
              <P>{r`With $K_T$ transmit and $K_R$ receive antennas the channel is a matrix, $\mathbf y=\mathbf H\mathbf x+\mathbf w$, and every antenna hears every other. The singular value decomposition $\mathbf H=\mathbf U\mathbf S\mathbf V^H$ untangles it. Send $\mathbf x=\mathbf V\mathbf x'$ and receive with $\mathbf U^H$:`}</P>
              <Eq>{r`y'_i=\sigma_i\,x'_i+w'_i,\qquad i=1,\dots,\min(K_T,K_R)`}</Eq>
              <P>{r`Rotations keep the power of the signal and the noise unchanged, so these are parallel channels with gains $\sigma_i^2/N_0$. Water-fill over them.`}</P>
              <Result
                name="MIMO capacity with the channel known at both ends"
                tex={r`C=\sum_i\log_2\!\left(1+\frac{\sigma_i^2P_i}{N_0}\right),\qquad \sum_i\sigma_i^2=\sum_{j,k}|h_{jk}|^2`}
              />
              <Result
                name="MIMO rate when only the receiver knows the channel"
                tex={r`C=\sum_i\log_2\!\left(1+\frac{\sigma_i^2}{K_T}\frac{P}{N_0}\right)`}
                when={r`The transmitter sends independent Gaussian streams of power $P/K_T$ from its antennas, in no preferred direction. For a given channel this equals $\log_2\det\big(\mathbf I+\frac{P}{K_TN_0}\mathbf H\mathbf H^H\big)$.`}
              />
              <P>{r`Without channel knowledge, power is wasted on weak directions. With a single receive antenna that costs a factor $K_T$ in power. With plenty of power and as many streams as transmit antennas it costs almost nothing, because water-filling would share the power equally anyway.`}</P>
              <MimoFigure />
              <Ask
                question={r`Set $h_{12}=1$, $h_{21}=1$, $h_{22}=1$. What happens?`}
                options={[
                  {
                    text: 'One stream carries everything.',
                    right: true,
                    reply: r`Both receive antennas hear exactly the same thing. The matrix has rank 1, $\sigma_1=2$ and $\sigma_2=0$: a power gain of 4, and a single stream.`,
                  },
                  {
                    text: 'The two streams become equal.',
                    reply: r`Equal singular values need orthogonal columns, as in $h_{12}=1$, $h_{21}=-1$, $h_{22}=1$.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'single-side',
          title: 'Antennas on one side only',
          body: (
            <>
              <P>{r`With one antenna at one end there is a single stream with $\sigma_1^2=\|\mathbf h\|^2=\sum_i|h_i|^2$, so`}</P>
              <Eq>{r`C=\log_2\!\left(1+\|\mathbf h\|^2\frac{P}{N_0}\right)`}</Eq>
              <List
                items={[
                  r`**Several receive antennas (SIMO).** Combine with weights $\mathbf h^H/\|\mathbf h\|$. This is **maximal ratio combining** (MRC). It aligns the phases and trusts strong antennas more.`,
                  r`**Several transmit antennas (MISO).** Send $\mathbf x=\frac{\mathbf h^*}{\|\mathbf h\|}\,x$, called maximal ratio transmission. The waves add in phase at the receiver. The transmitter must know $\mathbf h$.`,
                ]}
              />
              <P>{r`Both give power gain. Neither adds a second stream, so at high SNR they shift the curve and leave its slope alone. A second stream needs antennas at both ends.`}</P>
              <Derivation
                title="Why these weights are the best"
                steps={[
                  {
                    say: r`Combine with any vector $\mathbf g$. The output is $\mathbf g^H\mathbf h\,x+\mathbf g^H\mathbf w$.`,
                    tex: r`\SNR=\frac{|\mathbf g^H\mathbf h|^2}{\|\mathbf g\|^2}\cdot\frac{P}{N_0}`,
                  },
                  {
                    say: r`Cauchy-Schwarz bounds the fraction, with equality when $\mathbf g$ points along $\mathbf h$.`,
                    tex: r`\frac{|\mathbf g^H\mathbf h|^2}{\|\mathbf g\|^2}\le\|\mathbf h\|^2`,
                  },
                ]}
              />
            </>
          ),
        },
      ]}
    />
  )
}
