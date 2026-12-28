import { LocalizedLink as Link } from '@/lib/locale.tsx'
import { useLocale } from '@/lib/locale-context.ts'
import { useTitle } from '@/lib/use-title.ts'

export function NotFoundPage() {
  const { t } = useLocale()
  const title = t('Página no encontrada', 'Page not found')
  useTitle(title)
  return (
    <div className="mx-auto max-w-[46rem] px-4 py-20 sm:px-6">
      <h1 className="text-[2rem]">{title}</h1>
      <p className="mt-3">
        <Link to="/" className="prose-link">
          {t('Volver a las lecciones', 'Back to lessons')}
        </Link>
      </p>
    </div>
  )
}
