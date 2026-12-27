import { useEffect } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigationType,
} from 'react-router-dom'
import { toggleTheme, useTheme } from '@/lib/theme.ts'

function Mark() {
  return (
    <svg viewBox="0 0 32 32" className="size-7 shrink-0" aria-hidden>
      <path d="M3 28C5 15 12 8 29 5V28Z" fill="var(--rate)" />
      <path
        d="M3 28C5 15 12 8 29 5"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

function ThemeButton() {
  const theme = useTheme()
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
      className="grid size-9 place-items-center rounded-md hover:bg-tint"
    >
      <svg viewBox="0 0 20 20" className="size-5" aria-hidden>
        <circle
          cx="10"
          cy="10"
          r="7"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <path d="M10 3a7 7 0 0 1 0 14Z" fill="currentColor" />
      </svg>
    </button>
  )
}

const NAV = [
  { to: '/problems', name: 'Problems' },
  { to: '/formulas', name: 'Formulas' },
]

/** Back and forward keep the browser's own position. */
function ScrollToTarget() {
  const { pathname, hash } = useLocation()
  const type = useNavigationType()
  useEffect(() => {
    if (hash === '') {
      if (type !== 'POP') {
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
      return undefined
    }
    const target = document.getElementById(hash.slice(1))
    if (type !== 'POP') {
      target?.scrollIntoView()
      return undefined
    }
    // Opened from outside: the page still moves until its fonts are in.
    let wanted = true
    target?.scrollIntoView({ behavior: 'instant' })
    const again = async () => {
      await document.fonts.ready
      requestAnimationFrame(() => {
        if (wanted) {
          target?.scrollIntoView({ behavior: 'instant' })
        }
      })
    }
    again().catch(() => undefined)
    return () => {
      wanted = false
    }
  }, [pathname, hash, type])
  return null
}

export function Shell() {
  return (
    <div className="flex min-h-dvh flex-col">
      <ScrollToTarget />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-sheet focus:p-3"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-page">
        <div className="mx-auto flex h-14 max-w-[74rem] items-center gap-1 px-4 sm:gap-2 sm:px-6">
          <Link
            to="/"
            className="mr-auto flex items-center gap-2 font-bold whitespace-nowrap"
          >
            <Mark />
            Up to Capacity
          </Link>
          <nav className="flex items-center text-[0.98rem]">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-md px-2 py-1.5 hover:bg-tint sm:px-3 ${
                    isActive ? 'font-semibold underline underline-offset-4' : ''
                  }`
                }
              >
                {item.name}
              </NavLink>
            ))}
          </nav>
          <ThemeButton />
        </div>
      </header>
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <footer className="mt-20 border-t border-line">
        <div className="mx-auto flex max-w-[74rem] flex-wrap justify-between gap-x-8 gap-y-2 px-4 py-6 text-[0.95rem] text-soft sm:px-6">
          <p>
            Text is free to reuse under CC BY 4.0, code under the MIT licence.{' '}
            <a className="prose-link" href="/third-party-licences.md">
              Library licences
            </a>
          </p>
          <a
            className="prose-link"
            href="https://github.com/eliesgalvira/up-to-capacity"
          >
            Source on GitHub
          </a>
        </div>
      </footer>
    </div>
  )
}
