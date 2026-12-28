import { useEffect, type ReactNode } from 'react'
import {
  Link,
  NavLink,
  Navigate,
  useLocation,
  type LinkProps,
  type NavLinkProps,
} from 'react-router-dom'
import { LocaleContext, localizedPath, useLocale } from './locale-context.ts'

const DESCRIPTION = {
  es: 'Lecciones interactivas y problemas sobre capacidad de canal, desvanecimiento y sistemas inalámbricos multiusuario.',
  en: 'Interactive lessons and problems on channel capacity, fading channels, and multiuser wireless systems.',
} as const

export function LocaleProvider({ children }: { readonly children: ReactNode }) {
  const location = useLocation()
  const lang = new URLSearchParams(location.search).get('lang')
  const locale = lang === 'en' ? 'en' : 'es'
  useEffect(() => {
    document.documentElement.lang = locale
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', DESCRIPTION[locale])
  }, [locale])
  return (
    <LocaleContext value={locale}>
      {lang !== null && lang !== 'en' ? (
        <Navigate replace to={localizedPath(location, locale)} />
      ) : (
        children
      )}
    </LocaleContext>
  )
}

export function LocalizedLink({ to, ...props }: LinkProps) {
  const { locale } = useLocale()
  return <Link {...props} to={localizedPath(to, locale)} />
}

export function LocalizedNavLink({ to, ...props }: NavLinkProps) {
  const { locale } = useLocale()
  return <NavLink {...props} to={localizedPath(to, locale)} />
}
