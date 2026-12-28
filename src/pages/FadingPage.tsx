import { Ask, Derivation, Result, Slip, Table } from '@/components/blocks.tsx'
import { Lesson } from '@/components/Lesson.tsx'
import { Eq, P } from '@/components/Tex.tsx'
import {
  MultipathFigure,
  OutageCapacityFigure,
  RegimeFigure,
  TraceFigure,
} from '@/figures/fading.tsx'

const r = String.raw

export function FadingPage() {
  return (
    <Lesson
      lead="Moving a receiver by half a wavelength can drop the signal power by 20 dB or more. Even when the average SNR is high, sudden deep fades dominate reliability."
      sections={[
        {
          id: 'multipath',
          title: 'Multipath and coherence bandwidth',
          body: (
            <>
              <P>{r`Radio waves reach the receiver along multiple reflected paths with different delays. At some frequencies the paths add constructively; at others they cancel. The spread of arrival delays, the **delay spread** $T_d$, sets how fast the channel gain varies across frequency. Two frequencies closer than the **coherence bandwidth** experience roughly the same gain:`}</P>
              <Eq>{r`B_c\approx\frac{1}{T_d}`}</Eq>
              <MultipathFigure />
              <P>{r`A signal much narrower than $B_c$ experiences a single constant gain (**flat** fading). A wider signal spans peaks and notches (**frequency-selective** fading).`}</P>
            </>
          ),
        },
        {
          id: 'motion',
          title: 'Motion and coherence time',
          body: (
            <>
              <P>{r`When a receiver moves at speed $v$, each path length changes and its phase rotates. The maximum Doppler shift is $f_D=v f_c/c$, so the channel stays roughly constant for a **coherence time**`}</P>
              <Eq>{r`T_c\approx\frac{1}{f_D}=\frac{c}{v\,f_c}`}</Eq>
              <TraceFigure />
              <P>{r`Both $B_c$ and $T_c$ are order-of-magnitude scales; textbooks differ by small constant factors.`}</P>
              <P>{r`In typical wireless links, $T_d$ is on the order of microseconds while $T_c$ is milliseconds ($T_d\ll T_c$, an **underspread** channel). That leaves enough time to measure the channel with pilot symbols before it changes, so from here on we assume the receiver knows the channel (CSIR). Whether the transmitter also knows it (CSIT) is a separate question.`}</P>
            </>
          ),
        },
        {
          id: 'regimes',
          title: 'Four fading regimes',
          body: (
            <>
              <P>{r`In the **block fading** model, the channel is constant inside each time-frequency tile of size $T_c \times B_c$ and independent across tiles. Behavior depends on how many tiles a single codeword spans.`}</P>
              <RegimeFigure />
              <Table
                head={['', r`Bandwidth $< B_c$`, r`Bandwidth $> B_c$`]}
                rows={[
                  [
                    r`Duration $< T_c$`,
                    '**Slow, flat.** One fade governs the whole codeword.',
                    '**Slow, selective.** Frequency diversity across subbands.',
                  ],
                  [
                    r`Duration $> T_c$`,
                    '**Fast, flat.** Time diversity across fades.',
                    '**Fast, selective.** Diversity in both time and frequency.',
                  ],
                ]}
              />
              <Slip>{r`The ratio of codeword duration to $T_c$ determines whether fading is slow or fast. The same moving phone sees slow fading for a 1 ms control packet and fast fading for a 1 s video block.`}</Slip>
            </>
          ),
        },
        {
          id: 'rayleigh',
          title: 'Rayleigh fading and deep fades',
          body: (
            <>
              <P>{r`When many scattered paths arrive with no dominant line of sight, the central limit theorem makes the complex gain $h$ circularly symmetric Gaussian. Normalizing $\E[|h|^2]=1$, the channel energy $\beta=|h|^2$ is exponentially distributed with density $f(\beta)=e^{-\beta}$ for $\beta\ge 0$.`}</P>
              <P>{r`With mean SNR $\gamma$, the instantaneous SNR is $\gamma\beta$. A **deep fade** occurs when $\gamma\beta < 1$:`}</P>
              <Result
                name="Deep-fade probability"
                tex={r`\Pr(\gamma\beta<1)=1-e^{-1/\gamma}\approx\frac1\gamma`}
                when="Rayleigh fading at high mean SNR. Increasing power tenfold cuts deep fades only tenfold."
              />
              <P>{r`At high SNR, only the behavior of $f(\beta)$ near zero matters. If $f(\beta)\approx c\,\beta^Q$ near $\beta=0$, the deep-fade probability scales as $\gamma^{-(Q+1)}$. Single-antenna Rayleigh fading has $Q=0$; the next lesson shows how multiple antennas raise $Q$.`}</P>
            </>
          ),
        },
        {
          id: 'outage',
          title: 'Outage probability and outage capacity',
          body: (
            <>
              <P>{r`In slow fading, the transmitter picks a rate $R$ without knowing $\beta$. The instantaneous mutual information is $\log_2(1+\gamma\beta)$; whenever $\log_2(1+\gamma\beta)<R$, reliable transmission at rate $R$ is impossible in that channel state and the link is in **outage**.`}</P>
              <Result
                name="Outage probability"
                tex={r`\begin{aligned}P_{\text{out}}(R)&=\Pr\big(\log_2(1+\gamma\beta)<R\big)\\&=1-\exp\!\left(-\frac{2^R-1}{\gamma}\right)\approx\frac{2^R-1}{\gamma}\end{aligned}`}
                when="The first line holds for any fading distribution; the exponential is for single-antenna Rayleigh fading."
              />
              <P>{r`Because $\beta$ can be arbitrarily close to zero, the strict zero-outage capacity of slow Rayleigh fading is **0**. Instead, we fix a tolerable outage $\varepsilon$ and find the maximum rate $C_\varepsilon$ such that $P_{\text{out}}(C_\varepsilon)=\varepsilon$:`}</P>
              <Result
                name="Outage capacity"
                tex={r`C_\varepsilon=\log_2\!\big(1+\gamma\,F_\beta^{-1}(\varepsilon)\big)`}
                when={r`$F_\beta(x)=\Pr(\beta<x)$. For Rayleigh fading, $F_\beta^{-1}(\varepsilon)=\ln\frac{1}{1-\varepsilon}\approx\varepsilon$.`}
              />
              <P>{r`For $\varepsilon=1\%$, the effective SNR is scaled by roughly 0.01, a 20 dB penalty. At high SNR that subtracts $\log_2 100\approx 6.6$ b/s/Hz; at low SNR, where rate is proportional to SNR, it leaves only 1% of the AWGN capacity.`}</P>
              <OutageCapacityFigure />
              <P>{r`If the receiver can request retransmissions, average throughput is $\bar R=(1-P_{\text{out}}(R))\,R$. Maximizing $\bar R$ typically accepts a much higher outage probability than 1%.`}</P>
              <Ask
                question={r`A single-antenna Rayleigh link runs at $\gamma=20$ dB and $R=1$ b/s/Hz. How much extra power cuts outage from 1% to 0.01%?`}
                options={[
                  {
                    text: '20 dB more',
                    right: true,
                    reply: r`Since $P_{\text{out}}\approx(2^R-1)/\gamma$, reducing outage by 100× requires 100× more power (20 dB).`,
                  },
                  {
                    text: '3 dB more',
                    reply: r`Doubling the power only halves the outage, from 1% to 0.5%.`,
                  },
                  {
                    text: '10 dB more',
                    reply: r`Ten times the power reduces outage to 0.1%, only halfway on a log scale.`,
                  },
                ]}
              />
              <Derivation
                title="Deriving outage capacity"
                steps={[
                  {
                    say: r`Set the outage probability equal to $\varepsilon$.`,
                    tex: r`F_\beta\!\left(\frac{2^{R}-1}{\gamma}\right)=\varepsilon`,
                  },
                  {
                    say: r`Invert the CDF $F_\beta$ and solve for $R$.`,
                    tex: r`2^R-1=\gamma F_\beta^{-1}(\varepsilon)\;\Rightarrow\; R=\log_2\!\big(1+\gamma F_\beta^{-1}(\varepsilon)\big)`,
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
