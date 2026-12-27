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
      lead="Move your phone by a few centimetres and the signal can drop a hundredfold. The average power is fine. The trouble is the moment when it is not there."
      sections={[
        {
          id: 'multipath',
          title: 'Echoes make holes in the spectrum',
          body: (
            <>
              <P>{r`Radio waves reach the receiver along several paths with different delays. At some frequencies they add up, at others they cancel. The spread of the delays, the **delay spread** $T_d$, sets how quickly the gain changes with frequency. Two frequencies closer than the **coherence bandwidth** see about the same channel:`}</P>
              <Eq>{r`B_c\approx\frac{1}{T_d}`}</Eq>
              <MultipathFigure />
              <P>{r`A signal much narrower than $B_c$ sees one gain: **flat** fading. A wider one sees peaks and holes: **frequency-selective** fading.`}</P>
            </>
          ),
        },
        {
          id: 'motion',
          title: 'Motion makes holes in time',
          body: (
            <>
              <P>{r`When the phone moves at speed $v$, each path changes length and its phase turns. The largest shift is the Doppler frequency $f_D=v f_c/c$, and the channel stays about the same for a **coherence time**`}</P>
              <Eq>{r`T_c\approx\frac{1}{f_D}=\frac{c}{v\,f_c}`}</Eq>
              <TraceFigure />
              <P>{r`These are orders of magnitude. Books differ by small constant factors in both definitions.`}</P>
              <P>{r`Typical delays are microseconds and typical coherence times are milliseconds, so there is time to measure the channel with pilots before it changes. Such a channel is **underspread**, $T_d\ll T_c$. From here on the receiver always knows the channel. Whether the transmitter does is the interesting question.`}</P>
            </>
          ),
        },
        {
          id: 'regimes',
          title: 'Four regimes',
          body: (
            <>
              <P>{r`In the **block fading** model the channel is constant over tiles of $T_c$ by $B_c$ and independent from tile to tile. What matters is how many tiles one codeword covers.`}</P>
              <RegimeFigure />
              <Table
                head={['', r`Bandwidth below $B_c$`, r`Bandwidth above $B_c$`]}
                rows={[
                  [
                    r`Codeword shorter than $T_c$`,
                    '**Slow, flat.** One fade decides everything.',
                    '**Slow, selective.** Diversity in frequency.',
                  ],
                  [
                    r`Codeword longer than $T_c$`,
                    '**Fast, flat.** Diversity in time.',
                    '**Fast, selective.** Diversity in both.',
                  ],
                ]}
              />
              <Slip>{r`"Slow" and "fast" compare the codeword with the coherence time. The same phone at the same speed is in slow fading with a 1 ms packet and in fast fading with a 1 s video buffer.`}</Slip>
            </>
          ),
        },
        {
          id: 'rayleigh',
          title: 'Rayleigh fading and deep fades',
          body: (
            <>
              <P>{r`With many paths and no dominant one, the central limit theorem makes the gain $h$ a complex Gaussian. Normalise it so that $\E[|h|^2]=1$. Then the energy $\beta=|h|^2$ is exponential, $f(\beta)=e^{-\beta}$.`}</P>
              <P>{r`The received SNR is $\gamma\beta$, where $\gamma$ is the mean SNR. Call it a **deep fade** when $\gamma\beta<1$:`}</P>
              <Result
                name="Probability of a deep fade"
                tex={r`\Pr(\gamma\beta<1)=1-e^{-1/\gamma}\approx\frac1\gamma`}
                when="Rayleigh fading at high mean SNR. Ten times the power gives only ten times fewer deep fades."
              />
              <P>{r`Only the density near zero matters. If $f(\beta)\approx c\,\beta^{Q}$ there, the probability falls as $\gamma^{-(Q+1)}$. Rayleigh fading has $Q=0$. The next lesson raises $Q$.`}</P>
            </>
          ),
        },
        {
          id: 'outage',
          title: 'Outage',
          body: (
            <>
              <P>{r`In slow fading the transmitter picks a rate $R$ without knowing $\beta$. For this codeword the channel supports $\log_2(1+\gamma\beta)$. If that is below $R$, no code can save the packet. The link is in **outage**.`}</P>
              <Result
                name="Outage probability"
                tex={r`\begin{aligned}P_{\text{out}}(R)&=\Pr\big(\log_2(1+\gamma\beta)<R\big)\\&=1-\exp\!\left(-\frac{2^R-1}{\gamma}\right)\approx\frac{2^R-1}{\gamma}\end{aligned}`}
                when="The exponential is for Rayleigh fading with one antenna. The first equality is general."
              />
              <P>{r`However small $R$ is, the channel can be worse. So the strict capacity of slow Rayleigh fading is **zero**. The useful question is how fast you can go if you accept a loss of $\varepsilon$.`}</P>
              <Result
                name="Outage capacity"
                tex={r`C_\varepsilon=\log_2\!\big(1+\gamma\,F_\beta^{-1}(\varepsilon)\big)`}
                when={r`$F_\beta(x)=\Pr(\beta<x)$. For Rayleigh, $F_\beta^{-1}(\varepsilon)=\ln\frac{1}{1-\varepsilon}\approx\varepsilon$.`}
              />
              <P>{r`Accepting 1% losses multiplies the power by about 0.01, a 20 dB penalty. At high SNR that is a subtraction, $\log_2 100=6.6$ b/s/Hz. At low SNR the rate is proportional to power, so only 1% of it is left.`}</P>
              <OutageCapacityFigure />
              <P>{r`If the receiver can ask for a repeat, count the successful packets: $\bar R=(1-P_{\text{out}}(R))\,R$. The best rate accepts many more losses than 1%.`}</P>
              <Ask
                question={r`A link with one antenna runs at $\gamma=20$ dB and $R=1$ b/s/Hz. How much power would cut its outage from 1% to 0.01%?`}
                options={[
                  {
                    text: '20 dB more',
                    right: true,
                    reply: r`$P_{\text{out}}\approx(2^R-1)/\gamma$, so 100 times fewer outages need 100 times the power.`,
                  },
                  {
                    text: '3 dB more',
                    reply: r`Doubling the power only halves the outage: 0.5%.`,
                  },
                  {
                    text: '10 dB more',
                    reply: r`Ten times the power gives 0.1%. You are halfway in decibels.`,
                  },
                ]}
              />
              <Derivation
                title="From outage probability to outage capacity"
                steps={[
                  {
                    say: r`Set the outage equal to $\varepsilon$.`,
                    tex: r`F_\beta\!\left(\frac{2^{R}-1}{\gamma}\right)=\varepsilon`,
                  },
                  {
                    say: 'Invert the distribution and solve for the rate.',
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
