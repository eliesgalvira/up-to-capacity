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
      lead="OFDM subcarriers, antenna arrays, and fading time slots all act as parallel Gaussian channels sharing one power budget."
      sections={[
        {
          id: 'sum',
          title: 'Parallel channels and degrees of freedom',
          body: (
            <>
              <P>{r`Given $K$ complex channels $Y_i=h_iX_i+W_i$ with independent Gaussian noise, independent Gaussian inputs maximize the total rate:`}</P>
              <Eq>{r`C=\sum_{i=1}^K\log_2(1+g_iP_i),\qquad g_i=\frac{|h_i|^2}{N_0},\qquad \sum_iP_i\le P`}</Eq>
              <P>{r`When all $K$ channels have equal gain, equal power allocation is optimal, giving $K\log_2(1+\SNR/K)$. Adding channels raises capacity because the logarithm is steepest near zero: spreading power across more channels keeps each one in the high-slope region. Both $K$ and bandwidth $B$ ([lesson 5](/gaussian#bandwidth)) count **degrees of freedom**.`}</P>
              <DegreesFigure />
            </>
          ),
        },
        {
          id: 'water',
          title: 'Water-filling',
          body: (
            <>
              <P>{r`When channel gains differ, plot each channel as a vessel with floor height $1/g_i$ (stronger channels have lower floors). Pour total power $P$ into the vessel; it fills the lowest floors first up to a common water level $\nu$.`}</P>
              <Result
                name="Water-filling"
                tex={r`P_i=\left(\nu-\frac1{g_i}\right)^{\!+},\qquad \sum_iP_i=P`}
                when={r`$(x)^+=\max(x,0)$. Any channel with $1/g_i\ge\nu$ receives zero power.`}
              />
              <WaterfillFigure />
              <P>{r`At high total power, equal allocation nearly matches water-filling. At very low power, putting all power into the strongest channel nearly matches it. Water-filling matters most at intermediate SNR when channel gains differ widely.`}</P>
              <Derivation
                title="Why the optimal level is flat"
                steps={[
                  {
                    say: r`Moving a small increment of power between two active channels cannot improve the sum rate when their marginal gains match:`,
                    tex: r`\frac{\partial}{\partial P_i}\log_2(1+g_iP_i)=\frac{1}{\ln2}\cdot\frac{1}{1/g_i+P_i}`,
                  },
                  {
                    say: r`Equal derivatives require $1/g_i+P_i=\nu$ on every active channel.`,
                  },
                  {
                    say: r`If $1/g_i>\nu$, channel $i$ has a smaller derivative even at $P_i=0$, so it gets no power.`,
                  },
                ]}
              />
              <P>{r`**Computing by hand.** Sort the floors $1/g_1 \le \dots \le 1/g_K$. Assume the best $k$ channels are active and compute`}</P>
              <Eq>{r`\nu=\frac1k\Big(P+\sum_{i=1}^{k}\frac1{g_i}\Big)`}</Eq>
              <P>{r`Start with $k=K$. If $\nu \le 1/g_k$, drop channel $k$ and recompute with $k-1$ until $\nu > 1/g_k$.`}</P>
              <P>{r`**Example:** floors 1, 2, 5 with $P=3$. Trying $k=3$ gives $\nu=(3+8)/3=3.67<5$, so drop channel 3. Trying $k=2$ gives $\nu=(3+3)/2=3$, which exceeds both remaining floors, yielding powers $P_1=2$, $P_2=1$, $P_3=0$.`}</P>
              <Slip>{r`Water-filling allocates *more* power to stronger channels to maximize total rate. Boosting weak channels to hold a constant SNR is [channel inversion](/diversity#inversion), which has a different objective.`}</Slip>
            </>
          ),
        },
        {
          id: 'svd',
          title: 'MIMO via singular value decomposition',
          body: (
            <>
              <P>{r`With $K_T$ transmit and $K_R$ receive antennas, the channel is a matrix $\mathbf y=\mathbf H\mathbf x+\mathbf w$ where every receive antenna sees a mixture of all transmit antennas. Geometrically, $\mathbf H$ maps the unit sphere of transmit vectors to an ellipsoid at the receiver. The singular value decomposition $\mathbf H=\mathbf U\mathbf S\mathbf V^H$ aligns the axes: transmitting $\mathbf x=\mathbf V\mathbf x'$ and projecting the output with $\mathbf U^H$ decouples the matrix into independent scalar channels:`}</P>
              <Eq>{r`y'_i=\sigma_i\,x'_i+w'_i,\qquad i=1,\dots,\min(K_T,K_R)`}</Eq>
              <P>{r`Unitary rotations preserve both signal power and white noise statistics, leaving parallel channels with gains $\sigma_i^2/N_0$.`}</P>
              <Result
                name="MIMO capacity (CSIT + CSIR)"
                tex={r`C=\sum_i\log_2\!\left(1+\frac{\sigma_i^2P_i}{N_0}\right),\qquad \sum_i\sigma_i^2=\sum_{j,k}|h_{jk}|^2`}
                when="Optimal powers $P_i$ come from water-filling over the singular-value gains $\sigma_i^2/N_0$."
              />
              <Result
                name="MIMO capacity (CSIR only)"
                tex={r`C=\sum_i\log_2\!\left(1+\frac{\sigma_i^2}{K_T}\frac{P}{N_0}\right)`}
                when={r`Without transmit channel knowledge, the transmitter sends independent Gaussian streams of power $P/K_T$ from each antenna. Equivalently, $C=\log_2\det\big(\mathbf I+\frac{P}{K_TN_0}\mathbf H\mathbf H^H\big)$.`}
              />
              <P>{r`Without CSIT, power splits equally across all $K_T$ directions, even weak ones. With a single receive antenna this loses a factor of $K_T$ in power; at high SNR with full rank ($K_R\ge K_T$), equal power is already close to water-filling.`}</P>
              <MimoFigure />
              <Ask
                question={r`Set $h_{12}=1$, $h_{21}=1$, $h_{22}=1$ (with $h_{11}=1$). What happens to the two streams?`}
                options={[
                  {
                    text: 'Only one stream survives.',
                    right: true,
                    reply: r`Both receive antennas observe the exact same sum of inputs. The matrix has rank 1 with $\sigma_1=2$ and $\sigma_2=0$: a 4× power gain on one stream and zero gain on the second.`,
                  },
                  {
                    text: 'Both streams have equal gain.',
                    reply: r`Equal singular values require orthogonal columns, such as $h_{12}=1$, $h_{21}=-1$, $h_{22}=1$.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'single-side',
          title: 'Multiple antennas on one side (SIMO and MISO)',
          body: (
            <>
              <P>{r`With one antenna at either end, $\mathbf H$ is a vector $\mathbf h$, leaving a single spatial stream with gain $\sigma_1^2=\|\mathbf h\|^2=\sum_i|h_i|^2$:`}</P>
              <Eq>{r`C=\log_2\!\left(1+\|\mathbf h\|^2\frac{P}{N_0}\right)`}</Eq>
              <List
                items={[
                  r`**SIMO (multiple receive antennas).** Combining with weights $\mathbf h^H/\|\mathbf h\|$ is **maximal ratio combining (MRC)**, which aligns phases and weights each branch by its amplitude.`,
                  r`**MISO (multiple transmit antennas).** Transmitting $\mathbf x=\frac{\mathbf h^*}{\|\mathbf h\|}\,x$ is **maximal ratio transmission (MRT)**, focusing the waves in phase at the receiver. It requires CSIT.`,
                ]}
              />
              <P>{r`Both schemes deliver array power gain, shifting the capacity curve left in SNR without changing its high-SNR slope. Gaining extra parallel streams requires multiple antennas at both ends.`}</P>
              <Derivation
                title="Optimality of MRC weights"
                steps={[
                  {
                    say: r`Combining the receive vector with any weights $\mathbf g$ produces $\mathbf g^H\mathbf h\,x+\mathbf g^H\mathbf w$ with SNR:`,
                    tex: r`\SNR=\frac{|\mathbf g^H\mathbf h|^2}{\|\mathbf g\|^2}\cdot\frac{P}{N_0}`,
                  },
                  {
                    say: r`By Cauchy-Schwarz, this is maximized when $\mathbf g$ is parallel to $\mathbf h$.`,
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
