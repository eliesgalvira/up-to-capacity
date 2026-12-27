import { Ask, Derivation, Result, Slip } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import {
  BestUserFigure,
  OnOffFigure,
  SchedulerFigure,
  SumCapacityFigure,
} from '@/figures/multiuser.tsx'

const r = String.raw

export function ManyUsersPage() {
  return (
    <Lesson
      lead="For one link, fading is a nuisance. For a cell with many users, someone always has a good channel, and the more it moves the better."
      sections={[
        {
          id: 'no-csit',
          title: 'Users who do not know their channel',
          body: (
            <>
              <P>{r`$K$ users with independent Rayleigh fading transmit all the time with power $P$ each. The receiver decodes them jointly. The sum rate averages over the *sum* of the channel energies:`}</P>
              <Eq>{r`C_{\text{sum}}=\E\left[\log_2\!\left(1+\frac{P}{N_0}\sum_{k=1}^K|h_k|^2\right)\right]`}</Eq>
              <P>{r`This is the formula for $K$ receive antennas in [lesson 9](/fast-fading#ergodic), so the same sandwich holds. The sum rate lies between that of $K-1$ and $K$ users without fading. With many users the fading averages out.`}</P>
              <P>{r`FDMA puts one user in each band, so each band fades alone:`}</P>
              <Eq>{r`C_{\text{FDMA}}=\E\left[\log_2\!\left(1+\frac{KP}{N_0}|h|^2\right)\right]<C_{\text{sum}}\quad(K\ge2)`}</Eq>
              <Slip>{r`Without fading, FDMA is optimal for users of equal strength. In fast fading it is never optimal, even when all users have the same statistics.`}</Slip>
            </>
          ),
        },
        {
          id: 'best-user',
          title: 'Let the best user talk',
          body: (
            <>
              <P>{r`Now everyone knows the channels. At each instant the sum rate depends on the received power $\sum_kP_k|h_k|^2$. For a given total transmit power it is largest when all of it comes from the user with the best channel.`}</P>
              <Result
                name="Opportunistic transmission"
                tex={r`C_{\text{sum}}=\E\left[\log_2\!\left(1+\frac{P(\beta_{\max})\,\beta_{\max}}{N_0}\right)\right],\qquad P(\beta_{\max})=\Big(\nu-\frac{N_0}{\beta_{\max}}\Big)^{\!+}`}
                when={r`$\beta_{\max}=\max_k|h_k|^2$. Each user's average power is still $P$, because all users have the same statistics. The total average is $KP$.`}
              />
              <P>{r`The best of $K$ exponentials has mean $1+\frac12+\dots+\frac1K\approx\ln K+0.58$. It keeps growing, and it is almost never small.`}</P>
              <BestUserFigure />
              <P>{r`This is **multiuser diversity**. It adds rate on top of the channel without fading, whereas the diversity of lesson 8 only repaired the damage.`}</P>
              <SumCapacityFigure />
              <Ask
                question={r`At 0 dB with 16 users, which system carries the most?`}
                options={[
                  {
                    text: 'Rayleigh fading with full channel knowledge',
                    right: true,
                    reply: r`It carries more than twice what the channel without fading does. The scheduler rides the peaks.`,
                  },
                  {
                    text: 'The same users without fading',
                    reply: r`That is an upper limit only when the transmitters do not know the channel.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'on-off',
          title: 'A channel simple enough for paper',
          body: (
            <>
              <P>{r`Each user is ON with probability $p$ and gain 1, or OFF with gain 0. Serve anyone who is ON. The cell is idle only when everybody is OFF, so it works a share $1-(1-p)^K$ of the time, with the saved power added to those moments.`}</P>
              <Result
                name="ON/OFF users, best user served"
                tex={r`C_{\text{sum}}=a\log_2\!\left(1+\frac{KP}{a\,N_0}\right),\qquad a=1-(1-p)^K`}
                when={r`FDMA gives the same expression with $a=p$, whatever $K$ is.`}
              />
              <OnOffFigure />
              <Derivation
                title="Where the power boost comes from"
                steps={[
                  {
                    say: r`All users are alike, so each is served a share $a/K$ of the time.`,
                  },
                  {
                    say: r`To spend $P$ on average, it transmits with $P'$ when served.`,
                    tex: r`\frac aK P'=P\;\Rightarrow\;P'=\frac{KP}{a}`,
                  },
                  {
                    say: r`The cell sends at $\log_2(1+P'/N_0)$ during a share $a$ of the time.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'fairness',
          title: 'Keep it fair',
          body: (
            <>
              <P>{r`If one user is stronger on average, picking the highest rate starves the others. **Proportional fair** scheduling compares each user with itself:`}</P>
              <Eq>{r`k^*[n]=\arg\max_k\frac{R_k[n]}{T_k[n]}`}</Eq>
              <P>{r`Here $R_k[n]$ is the rate user $k$ could get now and $T_k[n]$ is its recent average. Each user is served near its own peaks. The averaging window sets how long a user may wait for one.`}</P>
              <SchedulerFigure />
              <P>{r`Three conditions make the gain real:`}</P>
              <List
                items={[
                  'The channels change within the delay that users accept.',
                  'The transmitter gets the channel state before it is out of date.',
                  'There are enough users with independent fades.',
                ]}
              />
            </>
          ),
        },
        {
          id: 'end',
          title: 'One formula behind all of them',
          body: (
            <>
              <P>{r`Every rate since [lesson 5](/gaussian) is $\log_2(1+\SNR)$ applied to something: a codeword, a subcarrier, an antenna stream, a fading state, a user. The skill is to see which parallel channels you have, who knows their quality, and where the power goes. The [problems](/problems) practise exactly that.`}</P>
            </>
          ),
        },
      ]}
    />
  )
}
