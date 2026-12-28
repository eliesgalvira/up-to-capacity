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
      lead="On a single constant-power link, fading lowers capacity. In a cell with many independently fading users, someone almost always has a strong channel, turning fading into a source of gain."
      sections={[
        {
          id: 'no-csit',
          title: 'Fading uplink without CSIT',
          body: (
            <>
              <P>{r`Suppose $K$ users with i.i.d. Rayleigh fading transmit continuously at power $P$ each, and the base station decodes them jointly. The ergodic sum capacity averages over the sum of their channel energies:`}</P>
              <Eq>{r`C_{\text{sum}}=\E\left[\log_2\!\left(1+\frac{P}{N_0}\sum_{k=1}^K|h_k|^2\right)\right]`}</Eq>
              <P>{r`Mathematically, this matches $K$-branch receive MRC in [lesson 9](/fast-fading#ergodic). The same bounds apply: sum capacity sits between the non-fading sum rates of $K-1$ and $K$ users, so fading averages out as $K$ grows.`}</P>
              <P>{r`Under FDMA, each user occupies its own subband and fades alone, losing the averaging across users:`}</P>
              <Eq>{r`C_{\text{FDMA}}=\E\left[\log_2\!\left(1+\frac{KP}{N_0}|h|^2\right)\right]<C_{\text{sum}}\quad(K\ge2)`}</Eq>
              <Slip>{r`In an AWGN uplink, equal-bandwidth FDMA is sum-optimal for symmetric users. In fast fading, FDMA is strictly suboptimal for all $K\ge 2$ even when users have identical statistics.`}</Slip>
            </>
          ),
        },
        {
          id: 'best-user',
          title: 'Opportunistic scheduling and multiuser diversity',
          body: (
            <>
              <P>{r`With CSIT at every user, instantaneous sum capacity depends on total received power $\sum_k P_k|h_k|^2$. For any total transmit power budget at a given slot, received power is maximized by assigning all of it to the single user with the largest $|h_k|^2$.`}</P>
              <Result
                name="Opportunistic sum capacity"
                tex={r`C_{\text{sum}}=\E\left[\log_2\!\left(1+\frac{P(\beta_{\max})\,\beta_{\max}}{N_0}\right)\right],\qquad P(\beta_{\max})=\Big(\nu-\frac{N_0}{\beta_{\max}}\Big)^{\!+}`}
                when={r`$\beta_{\max}=\max_k|h_k|^2$. By symmetry each user still averages power $P$, giving total average power $KP$.`}
              />
              <P>{r`The maximum of $K$ unit-mean exponentials has mean $H_K=1+\frac12+\dots+\frac1K\approx\ln K+0.58$. It grows logarithmically with $K$ and rarely falls near zero.`}</P>
              <BestUserFigure />
              <P>{r`This gain is **multiuser diversity**. Whereas antenna diversity (lesson 8) only mitigates fading losses, opportunistic scheduling exploits fading peaks to exceed the non-fading AWGN capacity.`}</P>
              <SumCapacityFigure />
              <Ask
                question={r`At total mean SNR $KP/N_0 = 0$ dB with 16 users, which system achieves the highest sum rate?`}
                options={[
                  {
                    text: 'Rayleigh fading with CSIT (best user transmits)',
                    right: true,
                    reply: r`Scheduling the strongest user gives 2.08 b/s/Hz at 0 dB with 16 users, compared with 1.00 b/s/Hz for AWGN.`,
                  },
                  {
                    text: 'Non-fading AWGN channel',
                    reply: r`AWGN is an upper bound only without CSIT. With CSIT, independent fading peaks exceed the constant gain of 1.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'on-off',
          title: 'The ON/OFF channel model',
          body: (
            <>
              <P>{r`For a closed-form example, assume each user is independently ON ($|h|^2=1$) with probability $p$ and OFF ($|h|^2=0$) otherwise. Scheduling any ON user keeps the cell active whenever at least one user is ON, a fraction $a=1-(1-p)^K$ of the time, concentrating the average power budget into active slots:`}</P>
              <Result
                name="ON/OFF opportunistic capacity"
                tex={r`C_{\text{sum}}=a\log_2\!\left(1+\frac{KP}{a\,N_0}\right),\qquad a=1-(1-p)^K`}
                when={r`FDMA yields the same expression with $a=p$, independent of $K$ at fixed total power $KP$.`}
              />
              <OnOffFigure />
              <Derivation
                title="Active-slot power scaling"
                steps={[
                  {
                    say: r`By symmetry, each of the $K$ users transmits a fraction $a/K$ of the time.`,
                  },
                  {
                    say: r`To maintain average power $P$, a scheduled user transmits at peak power $P'$:`,
                    tex: r`\frac aK P'=P\;\Rightarrow\;P'=\frac{KP}{a}`,
                  },
                  {
                    say: r`The cell carries $\log_2(1+P'/N_0)$ during fraction $a$ of the slots.`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'fairness',
          title: 'Proportional fair scheduling',
          body: (
            <>
              <P>{r`When users have unequal average SNRs, always picking the highest instantaneous rate starves cell-edge users. **Proportional fair** scheduling normalizes each user's current rate $R_k[n]$ by its moving average throughput $T_k[n]$:`}</P>
              <Eq>{r`k^*[n]=\arg\max_k\frac{R_k[n]}{T_k[n]}`}</Eq>
              <P>{r`Each user is served when its channel is strong relative to its own average. The averaging window controls how long a user waits for a favorable peak.`}</P>
              <SchedulerFigure />
              <P>{r`Multiuser diversity requires three conditions in practice:`}</P>
              <List
                items={[
                  "Channels vary fast enough within users' delay budgets to hit peaks.",
                  'Channel-state feedback arrives before the channel changes.',
                  'Enough users fade independently.',
                ]}
              />
            </>
          ),
        },
        {
          id: 'end',
          title: 'Summary',
          body: (
            <>
              <P>{r`Every capacity formula from [lesson 5](/gaussian) onward applies $\log_2(1+\SNR)$ to a set of parallel channels: frequency subcarriers, MIMO singular modes, fading states, or scheduled users. Analyzing any wireless link comes down to identifying the parallel channels, what each end knows about them, and how power is allocated across them. Practice applying these tools in the [problem set](/problems).`}</P>
            </>
          ),
        },
      ]}
    />
  )
}
