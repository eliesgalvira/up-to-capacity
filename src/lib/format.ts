/** Number formatting for readouts and problem text. Real minus sign, no NaN. */
export function fix(x: number, digits = 2): string {
  if (!Number.isFinite(x)) {
    return x > 0 ? '∞' : '−∞'
  }
  const s = x.toFixed(digits)
  return Number(s) === 0 ? s.replace('-', '') : s.replace('-', '−')
}

/** Drops trailing zeros: 0.50 becomes 0.5. */
export function num(x: number, digits = 3): string {
  return String(Number(x.toFixed(digits))).replace('-', '−')
}

export function pct(x: number, digits = 0): string {
  return `${fix(100 * x, digits)}%`
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹'

function superscript(n: number): string {
  return (
    (n < 0 ? '⁻' : '') +
    String(Math.abs(n))
      .split('')
      .map((d) => SUPERSCRIPT[Number(d)] ?? '')
      .join('')
  )
}

/** Plain digits down to 0.001, powers of ten below that. */
export function prob(x: number): string {
  if (x <= 1e-15) {
    return '< 10⁻¹⁵'
  }
  if (x >= 0.001) {
    return x > 0.999 && x < 1 ? '> 0.999' : fix(x, 3)
  }
  const e = Math.floor(Math.log10(x))
  const mantissa = x / 10 ** e
  const m = mantissa.toFixed(1)
  return m === '10.0'
    ? `1.0×10${superscript(e + 1)}`
    : `${m}×10${superscript(e)}`
}

export function powerOfTen(e: number): string {
  return e === 0 ? '1' : e === 1 ? '10' : `10${superscript(e)}`
}

export function db(x: number, digits = 1): string {
  return `${fix(10 * Math.log10(x), digits)} dB`
}
