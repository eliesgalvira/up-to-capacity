import { useEffect } from 'react'
import { partsFor } from '@/content/units.ts'
import { BlockErrorFigure } from '@/figures/channels.tsx'
import { LocalizedLink as Link } from '@/lib/locale.tsx'
import { useLocale } from '@/lib/locale-context.ts'

export function HomePage() {
  const { locale, t } = useLocale()
  const parts = partsFor(locale)
  useEffect(() => {
    document.title = 'Up to Capacity'
  }, [])
  return (
    <div className="mx-auto max-w-[74rem] px-4 sm:px-6">
      <div className="grid gap-x-14 gap-y-6 pt-10 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:pt-14">
        <div className="lg:pt-6">
          <h1 className="text-[2.6rem] leading-[1.05] sm:text-[3.6rem]">
            Up to Capacity
          </h1>
          <p className="mt-5 text-[1.25rem] leading-relaxed">
            {t(
              'Doce lecciones interactivas sobre capacidad de canal y sistemas inalámbricos, desde la entropía de un símbolo hasta el desvanecimiento multiusuario.',
              'Twelve interactive lessons on channel capacity and wireless systems, from single-symbol entropy to multiuser fading.',
            )}
          </p>
          <p className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/entropy"
              className="rounded-md bg-ink px-4 py-2 font-semibold text-page"
            >
              {t('Empezar lección 1', 'Start lesson 1')}
            </Link>
            <Link
              to="/problems"
              className="rounded-md border border-line-strong bg-sheet px-4 py-2 font-semibold hover:border-ink"
            >
              {t('Problemas', 'Practice problems')}
            </Link>
          </p>
        </div>
        <div className="-mt-1 min-w-0">
          <BlockErrorFigure />
        </div>
      </div>
      <div className="mt-10 grid gap-x-12 gap-y-12 lg:grid-cols-3">
        {parts.map((part) => (
          <section key={part.name}>
            <h2 className="border-b border-line-strong pb-2 text-[1.3rem]">
              {part.name}
            </h2>
            <ol>
              {part.units.map((unit) => (
                <li key={unit.path} className="border-b border-line">
                  <Link to={unit.path} className="group flex gap-3 py-3">
                    <span className="w-6 shrink-0 text-right font-mono text-soft">
                      {unit.number}
                    </span>
                    <span>
                      <span className="font-semibold group-hover:underline">
                        {unit.title}
                      </span>
                      <span className="block leading-snug text-soft">
                        {unit.asks}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  )
}
