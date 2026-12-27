import { Fragment, type ReactNode, type SVGProps } from 'react'

interface Piece {
  readonly text: string
  readonly kind: 'text' | 'var' | 'roman'
  readonly shift: -1 | 0 | 1
}

function mathPieces(source: string): Array<Piece> {
  const pieces: Array<Piece> = []
  let i = 0
  const push = (text: string, shift: -1 | 0 | 1) => {
    for (const run of text.match(/[A-Za-zα-ωΑ-Ω]+|[^A-Za-zα-ωΑ-Ω]+/g) ?? []) {
      const isVar = /^[A-Za-zα-ωΑ-Ω]$/.test(run)
      pieces.push({ text: run, kind: isVar ? 'var' : 'roman', shift })
    }
  }
  while (i < source.length) {
    const c = source[i] ?? ''
    if (c === '_' || c === '^') {
      const shift = c === '_' ? -1 : 1
      if (source[i + 1] === '{') {
        const end = source.indexOf('}', i)
        push(source.slice(i + 2, end), shift)
        i = end + 1
      } else {
        push(source[i + 1] ?? '', shift)
        i += 2
      }
    } else {
      let j = i
      while (j < source.length && source[j] !== '_' && source[j] !== '^') {
        j += 1
      }
      push(source.slice(i, j), 0)
      i = j
    }
  }
  return pieces
}

/**
 * SVG text with a tiny math dialect: `$C_ε$`, `$2^{NH}$`. Single letters are
 * italic in the KaTeX face, so labels match the formulas in the prose.
 */
export function SvgText({
  children,
  ...props
}: { readonly children: string } & Omit<SVGProps<SVGTextElement>, 'children'>) {
  const pieces = children
    .split('$')
    .flatMap(
      (part, i): Array<Piece> =>
        i % 2 === 1
          ? mathPieces(part)
          : part === ''
            ? []
            : [{ text: part, kind: 'text', shift: 0 }],
    )
  return (
    <text {...props}>
      {pieces.map((piece, i): ReactNode => {
        const dy = ((pieces[i - 1]?.shift ?? 0) - piece.shift) * 4
        const className =
          piece.kind === 'var' ? 'm' : piece.kind === 'roman' ? 'r' : undefined
        return (
          <Fragment key={i}>
            <tspan
              className={className}
              dy={dy === 0 ? undefined : dy}
              style={piece.shift === 0 ? undefined : { fontSize: '0.8em' }}
            >
              {piece.text}
            </tspan>
          </Fragment>
        )
      })}
    </text>
  )
}
