import katex from 'katex'
import { Fragment, useLayoutEffect, useRef, type ReactNode } from 'react'
import { LocalizedLink as Link } from '@/lib/locale.tsx'

const cache = new Map<string, string>()

function render(latex: string, displayMode: boolean): string {
  const key = (displayMode ? 'D' : 'I') + latex
  const hit = cache.get(key)
  if (hit !== undefined) {
    return hit
  }
  const html = katex.renderToString(latex, {
    displayMode,
    throwOnError: false,
    strict: 'ignore',
    macros: {
      '\\SNR': '\\mathsf{SNR}',
      '\\E': '\\mathbb{E}',
      '\\bits': '\\ \\text{bits}',
      '\\EbN': '\\frac{E_b}{N_0}',
    },
  })
  cache.set(key, html)
  return html
}

export function Tex({ children }: { readonly children: string }) {
  return <span dangerouslySetInnerHTML={{ __html: render(children, false) }} />
}

/** Splits at top-level `\\qquad`, so statements side by side can wrap. */
function statements(latex: string): ReadonlyArray<string> {
  const parts: Array<string> = []
  let depth = 0
  let from = 0
  for (const { 0: token, index } of latex.matchAll(
    /\\qquad|\\begin|\\end|\\left|\\right|\\[{}]|[{}]/g,
  )) {
    if (token === '\\qquad' && depth === 0) {
      parts.push(latex.slice(from, index))
      from = index + token.length
    } else if (token === '{' || token === '\\begin' || token === '\\left') {
      depth += 1
    } else if (token === '}' || token === '\\end' || token === '\\right') {
      depth -= 1
    }
  }
  return [...parts, latex.slice(from)].map((p) => p.trim())
}

/** The smallest a display formula shrinks to before it scrolls instead. */
const SMALLEST = 0.74

/** Below this share of the normal size, a formula breaks into lines first. */
const BREAK = 0.86

/**
 * Display formula. In a narrow column it shrinks a little, then breaks at its
 * relations, then shrinks more, and only then scrolls in its own box.
 */
export function Eq({
  children,
  note,
}: {
  readonly children: string
  readonly note?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const box = ref.current
    if (box === null) {
      return undefined
    }
    const fit = () => {
      box.style.fontSize = ''
      box.classList.remove('breaks')
      let room = box.clientWidth / box.scrollWidth
      if (room < BREAK) {
        box.classList.add('breaks')
        room = box.clientWidth / box.scrollWidth
      }
      if (room < 1) {
        box.style.fontSize = `${Math.max(SMALLEST, room * 0.985)}em`
      }
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(box)
    document.fonts.addEventListener('loadingdone', fit)
    return () => {
      observer.disconnect()
      document.fonts.removeEventListener('loadingdone', fit)
    }
  }, [children])
  return (
    <div className="py-1">
      <div
        ref={ref}
        className="scroll-x flex flex-wrap items-center justify-center gap-x-[2.2em] gap-y-2 px-1 py-2"
      >
        {statements(children).map((part) => (
          <div
            key={part}
            className="min-w-0"
            dangerouslySetInnerHTML={{ __html: render(part, true) }}
          />
        ))}
      </div>
      {note === undefined ? null : (
        <p className="text-center text-[0.95rem] text-soft">
          <T>{note}</T>
        </p>
      )}
    </div>
  )
}

const TOKEN = /(\$[^$]+\$|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g

/** Inline text with $math$, **strong**, *emphasis* and [links](/path). */
export function T({ children }: { readonly children: string }) {
  return children.split(TOKEN).map((part, i): ReactNode => {
    if (part.startsWith('$') && part.length > 1) {
      return <Tex key={i}>{part.slice(1, -1)}</Tex>
    }
    if (part.startsWith('**')) {
      return (
        <strong key={i} className="font-semibold">
          <T>{part.slice(2, -2)}</T>
        </strong>
      )
    }
    if (part.startsWith('*') && part.length > 1) {
      return <em key={i}>{part.slice(1, -1)}</em>
    }
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part)
    if (link !== null) {
      const [, label = '', href = ''] = link
      return href.startsWith('/') || href.startsWith('#') ? (
        <Link key={i} to={href} className="prose-link">
          {label}
        </Link>
      ) : (
        <a key={i} href={href} className="prose-link">
          {label}
        </a>
      )
    }
    return <Fragment key={i}>{part}</Fragment>
  })
}

export function P({ children }: { readonly children: string }) {
  return (
    <p>
      <T>{children}</T>
    </p>
  )
}

export function List({ items }: { readonly items: ReadonlyArray<string> }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-line-strong">
      {items.map((item) => (
        <li key={item}>
          <T>{item}</T>
        </li>
      ))}
    </ul>
  )
}
