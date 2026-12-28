import { useEffect, useRef } from 'react'
import {
  Link as LanguageLink,
  Outlet,
  useLocation,
  useNavigationType,
} from 'react-router-dom'
import {
  LocalizedLink as Link,
  LocalizedNavLink as NavLink,
} from '@/lib/locale.tsx'
import { localizedPath, useLocale, type Locale } from '@/lib/locale-context.ts'
import { toggleTheme, useTheme } from '@/lib/theme.ts'

function Mark() {
  return (
    <svg viewBox="0 0 32 32" className="size-5 shrink-0 sm:size-7" aria-hidden>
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
  const { t } = useLocale()
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        theme === 'dark'
          ? t('Usar tema claro', 'Use light theme')
          : t('Usar tema oscuro', 'Use dark theme')
      }
      className="grid size-7 shrink-0 place-items-center rounded-md hover:bg-tint sm:size-9"
    >
      <svg viewBox="0 0 20 20" className="size-4.5 sm:size-5" aria-hidden>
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

function LanguageSwitch() {
  const { locale, t } = useLocale()
  const location = useLocation()
  return (
    <div
      className="flex shrink-0 overflow-hidden rounded-md border border-line-strong font-mono text-[0.68rem] sm:text-xs"
      role="group"
      aria-label={t('Idioma', 'Language')}
    >
      {(['es', 'en'] satisfies Array<Locale>).map((language) => (
        <LanguageLink
          key={language}
          to={localizedPath(location, language)}
          lang={language}
          aria-current={language === locale ? 'true' : undefined}
          className={`px-1.5 py-1 transition-colors sm:px-2 sm:py-1.5 ${
            language === locale
              ? 'bg-ink font-semibold text-page'
              : 'bg-sheet text-ink hover:bg-tint'
          }`}
        >
          {language.toUpperCase()}
        </LanguageLink>
      ))}
    </div>
  )
}

/** Back and forward keep the browser's own position; locale switches keep hash targets aligned. */
function ScrollToTarget() {
  const { pathname, hash } = useLocation()
  const { locale } = useLocale()
  const type = useNavigationType()
  const previous = useRef({ pathname, locale })
  useEffect(() => {
    const localeChanged =
      previous.current.pathname === pathname &&
      previous.current.locale !== locale
    previous.current = { pathname, locale }

    if (hash === '') {
      if (!localeChanged && type !== 'POP') {
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
      return undefined
    }
    const target = document.getElementById(hash.slice(1))
    if (localeChanged) {
      const frame = window.requestAnimationFrame(() => {
        target?.scrollIntoView({ behavior: 'instant' })
      })
      return () => {
        window.cancelAnimationFrame(frame)
      }
    }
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
  }, [pathname, hash, type, locale])
  return null
}

export function Shell() {
  const { t } = useLocale()
  const nav = [
    { to: '/problems', name: t('Problemas', 'Problems') },
    { to: '/formulas', name: t('Fórmulas', 'Formulas') },
  ]
  return (
    <div className="flex min-h-dvh flex-col">
      <ScrollToTarget />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-sheet focus:p-3"
      >
        {t('Ir al contenido', 'Skip to content')}
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-page">
        <div className="mx-auto flex h-14 max-w-[74rem] items-center gap-0.5 px-2.5 sm:gap-2 sm:px-6">
          <Link
            to="/"
            className="mr-auto flex items-center gap-1 text-[0.8rem] font-bold tracking-tight whitespace-nowrap sm:gap-2 sm:text-base sm:tracking-normal"
          >
            <Mark />
            Up to Capacity
          </Link>
          <nav
            aria-label={t('Principal', 'Main')}
            className="flex items-center text-[0.78rem] sm:text-[0.98rem]"
          >
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-md px-1 py-1.5 hover:bg-tint sm:px-3 ${
                    isActive ? 'font-semibold underline underline-offset-4' : ''
                  }`
                }
              >
                {item.name}
              </NavLink>
            ))}
          </nav>
          <LanguageSwitch />
          <ThemeButton />
        </div>
      </header>
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <footer className="mt-20 border-t border-line">
        <div className="mx-auto flex max-w-[74rem] flex-wrap justify-between gap-x-8 gap-y-2 px-4 py-6 text-[0.95rem] text-soft sm:px-6">
          <p>
            {t(
              'Texto bajo CC BY 4.0, código bajo MIT.',
              'Text under CC BY 4.0, code under MIT.',
            )}{' '}
            <a className="prose-link" href="/third-party-licences.md">
              {t('Licencias de terceros', 'Third-party licenses')}
            </a>
          </p>
          <a
            className="prose-link"
            href="https://github.com/eliesgalvira/up-to-capacity"
          >
            GitHub
          </a>
        </div>
      </footer>
    </div>
  )
}
