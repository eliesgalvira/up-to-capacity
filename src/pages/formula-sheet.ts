const r = String.raw

export interface Formula {
  readonly name: string
  readonly tex: string
  readonly note?: string
}

/** Formulas by lesson path. */
export const SECTIONS: Record<string, ReadonlyArray<Formula>> = {
  '/entropy': [
    {
      name: 'Entropy',
      tex: r`H(X)=\sum_ip_i\log_2\tfrac1{p_i}\le\log_2N_x`,
      note: 'Equality for a uniform distribution.',
    },
    {
      name: 'KL divergence',
      tex: r`D(p\|q)=\sum_ip_i\log_2\tfrac{p_i}{q_i}\ge0`,
    },
    {
      name: 'Mutual information',
      tex: r`\begin{aligned}I(X;Y)&=H(X)+H(Y)-H(X,Y)\\&=H(X)-H(X|Y)=H(Y)-H(Y|X)\end{aligned}`,
    },
    {
      name: 'Grouping property',
      tex: r`H(p_1,\dots,p_N)=F(p_1)+(1-p_1)H\big(\tfrac{p_2}{1-p_1},\dots\big)`,
    },
  ],
  '/compression': [
    { name: 'Kraft-McMillan', tex: r`\sum_i2^{-\ell_i}\le1` },
    {
      name: 'Block code length',
      tex: r`H(X)\le\tfrac1N\bar L_N<H(X)+\tfrac1N`,
      note: 'Optimal code for $N$-symbol blocks of a memoryless source.',
    },
    {
      name: 'Typical sequences',
      tex: r`p(\mathbf x)\approx2^{-NH(X)},\quad\text{about }2^{NH(X)}\text{ sequences}`,
    },
  ],
  '/channels': [
    { name: 'Capacity', tex: r`C=\max_{p(x)}I(X;Y)` },
    {
      name: 'Symmetric channel',
      tex: r`C=\log_2N_y-H(\text{row})`,
      note: r`BSC: $1-F(p)$.`,
    },
    {
      name: 'BEC and Z-channel',
      tex: r`C_{\text{BEC}}=1-p,\qquad C_Z=\log_2\!\big(1+(1-p)p^{p/(1-p)}\big)`,
    },
    { name: 'Switched channels', tex: r`2^C=2^{C_1}+2^{C_2}` },
    {
      name: 'Data processing',
      tex: r`X\to Y\to Z\Rightarrow I(X;Z)\le I(X;Y)`,
    },
  ],
  '/coding-theorem': [
    {
      name: 'Error exponent',
      tex: r`R<C\Rightarrow P_e\le2^{-NE(R)}\to0`,
    },
    {
      name: "Fano's inequality",
      tex: r`H(X|Y)\le F(P_e)+P_e\log_2(N_x-1)`,
    },
    { name: 'Bit error floor ($R>C$)', tex: r`R\,(1-F(P_b))\le C` },
  ],
  '/gaussian': [
    {
      name: 'Gaussian differential entropy',
      tex: r`h=\tfrac12\log_2(2\pi e\sigma^2)`,
      note: r`Maximum for variance $\sigma^2$.`,
    },
    {
      name: 'AWGN capacity',
      tex: r`C=\tfrac12\log_2(1+\SNR)\ \text{real},\quad\log_2(1+\SNR)\ \text{complex}`,
    },
    {
      name: 'Bandlimited AWGN',
      tex: r`C=B\log_2\!\big(1+\tfrac{P}{N_0B}\big)\le\tfrac{P}{N_0\ln2}`,
    },
    {
      name: 'Minimum energy per bit',
      tex: r`\EbN\ge\frac{2^\eta-1}{\eta}\ge\ln2=-1.59\text{ dB}`,
    },
  ],
  '/parallel': [
    {
      name: 'Water-filling',
      tex: r`P_i=\big(\nu-\tfrac1{g_i}\big)^+,\quad\nu=\tfrac1k\Big(P+\sum_{i\le k}\tfrac1{g_i}\Big)`,
      note: r`$k$ active channels.`,
    },
    {
      name: 'MIMO with CSIT',
      tex: r`\mathbf H=\mathbf U\mathbf S\mathbf V^H,\quad C=\sum_i\log_2\!\big(1+\sigma_i^2P_i/N_0\big)`,
    },
    {
      name: 'SIMO / MISO',
      tex: r`C=\log_2\!\big(1+\|\mathbf h\|^2\gamma\big)`,
    },
    {
      name: 'MIMO without CSIT',
      tex: r`C=\sum_i\log_2\!\big(1+\tfrac{\sigma_i^2}{K_T}\tfrac P{N_0}\big)`,
    },
  ],
  '/fading': [
    {
      name: 'Coherence scales',
      tex: r`B_c\approx\tfrac1{T_d},\qquad T_c\approx\tfrac1{f_D}=\tfrac{c}{vf_c}`,
    },
    {
      name: 'Rayleigh outage',
      tex: r`P_{\text{out}}=1-e^{-(2^R-1)/\gamma}\approx\tfrac{2^R-1}\gamma`,
    },
    {
      name: 'Outage capacity',
      tex: r`C_\varepsilon=\log_2\!\big(1+\gamma F_\beta^{-1}(\varepsilon)\big)`,
      note: r`$F_\beta(x)=\Pr(\beta<x)$. Single Rayleigh branch: $F_\beta^{-1}(\varepsilon)=\ln\frac1{1-\varepsilon}\approx\varepsilon$.`,
    },
  ],
  '/diversity': [
    {
      name: '$K$-branch MRC outage',
      tex: r`P_{\text{out}}\approx\tfrac1{K!}\big(\tfrac{2^R-1}\gamma\big)^K`,
      note: r`Selection combining drops $K!$. Alamouti ($K=2$) replaces $\gamma$ with $\gamma/2$.`,
    },
    {
      name: 'Outage capacity ($K$ branches)',
      tex: r`C_\varepsilon\approx\log_2\!\big(1+\gamma(K!\varepsilon)^{1/K}\big)`,
    },
    {
      name: 'Channel inversion',
      tex: r`C=\log_2\!\big(1+\tfrac{\gamma}{\E[1/\beta]}\big)=\log_2\!\big(1+(K-1)\gamma\big)`,
    },
  ],
  '/fast-fading': [
    {
      name: 'Ergodic capacity',
      tex: r`C_{\text{erg}}=\E[\log_2(1+\gamma\beta)]`,
      note: r`Rayleigh at high SNR: 0.83 bits (2.5 dB) below AWGN.`,
    },
    {
      name: '$K$-antenna bounds',
      tex: r`\log_2(1+(K-1)\gamma)\le C_{\text{erg}}\le\log_2(1+K\gamma)`,
    },
    {
      name: 'Water-filling over time',
      tex: r`P(\beta)=\big(\nu-\tfrac{N_0}\beta\big)^+,\quad\E[P(\beta)]=P`,
    },
  ],
  '/uplink': [
    {
      name: 'Two-user MAC region',
      tex: r`\begin{aligned}R_k&\le\log_2(1+S_k)\\R_1+R_2&\le\log_2(1+S_1+S_2)\end{aligned}`,
    },
    {
      name: 'Symmetric rate',
      tex: r`\min\big(\log_2(1+S_1),\log_2(1+S_2),\tfrac12\log_2(1+S_1+S_2)\big)`,
    },
    {
      name: 'SIC (user 1 first)',
      tex: r`R_1=\log_2\!\big(1+\tfrac{S_1}{1+S_2}\big),\quad R_2=\log_2(1+S_2)`,
    },
    {
      name: 'Uplink FDMA',
      tex: r`R_1=a\log_2\!\big(1+\tfrac{S_1}a\big),\quad\text{optimal at }a=\tfrac{S_1}{S_1+S_2}`,
    },
    {
      name: 'Treat interference as noise',
      tex: r`K\log_2\!\big(1+\tfrac{P}{N_0+(K-1)P}\big)\to\log_2e`,
    },
  ],
  '/downlink': [
    {
      name: 'Superposition coding',
      tex: r`R_1=\log_2(1+\alpha\gamma_1),\quad R_2=\log_2\!\big(1+\tfrac{(1-\alpha)\gamma_2}{1+\alpha\gamma_2}\big)`,
      note: r`$\gamma_1>\gamma_2$. User 1 cancels user 2.`,
    },
  ],
  '/many-users': [
    {
      name: 'All users transmit (no CSIT)',
      tex: r`C=\E\big[\log_2(1+\tfrac{P}{N_0}\textstyle\sum_k|h_k|^2)\big]`,
    },
    {
      name: 'Opportunistic (CSIT)',
      tex: r`C=\E\big[\log_2(1+\tfrac{P(\beta_{\max})\beta_{\max}}{N_0})\big],\quad\E[\beta_{\max}]=\textstyle\sum_{k=1}^K\tfrac1k`,
    },
    {
      name: 'ON/OFF multiuser',
      tex: r`C=a\log_2\!\big(1+\tfrac{KP}{aN_0}\big),\quad a=1-(1-p)^K`,
    },
  ],
}
