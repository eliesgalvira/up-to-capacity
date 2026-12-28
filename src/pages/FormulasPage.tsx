import { Eq, T } from '@/components/Tex.tsx'
import { partsFor } from '@/content/units.ts'
import { LocalizedLink as Link } from '@/lib/locale.tsx'
import { useLocale } from '@/lib/locale-context.ts'
import { useTitle } from '@/lib/use-title.ts'
import { formulaSectionsFor } from './formula-sheet.ts'

const r = String.raw

export function FormulasPage() {
  const { locale, t } = useLocale()
  const parts = partsFor(locale)
  const sections = formulaSectionsFor(locale)
  const title = t('Fórmulas', 'Formulas')
  useTitle(title)
  return (
    <div className="mx-auto max-w-[74rem] px-4 pt-10 sm:px-6">
      <h1 className="text-[2rem] leading-tight sm:text-[2.5rem]">{title}</h1>
      <p className="mt-4 max-w-[42rem] text-[1.15rem]">
        <T>
          {t(
            r`Los logaritmos son en base 2 salvo cuando se escribe $\ln$. En toda la hoja, $\gamma$ es la SNR media, $\beta$ es la energía del canal (media 1 por rama) y $F(p)$ es la entropía binaria.`,
            r`Logarithms are base 2 unless written $\ln$. Throughout, $\gamma$ is the mean SNR, $\beta$ is the channel energy (mean 1 per branch), and $F(p)$ is the binary entropy.`,
          )}
        </T>
      </p>
      {parts.map((part) => (
        <section key={part.name} className="mt-12">
          <h2 className="border-b border-line-strong pb-2 text-[1.5rem]">
            {part.name}
          </h2>
          {part.units.map((unit) => (
            <div
              key={unit.path}
              className="grid gap-x-10 border-b border-line py-5 lg:grid-cols-[13rem_minmax(0,1fr)]"
            >
              <h3 className="mb-3 leading-snug">
                <Link to={unit.path} className="hover:underline">
                  {unit.title}
                </Link>
              </h3>
              <dl className="grid min-w-0 gap-x-10 gap-y-5 md:grid-cols-2">
                {(sections[unit.path] ?? []).map((f) => (
                  <div key={f.name} className="min-w-0">
                    <dt className="text-[0.95rem] text-soft">
                      <T>{f.name}</T>
                    </dt>
                    <dd>
                      <Eq>{f.tex}</Eq>
                      {f.note === undefined ? null : (
                        <p className="text-[0.92rem] text-soft">
                          <T>{f.note}</T>
                        </p>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </section>
      ))}
    </div>
  )
}
