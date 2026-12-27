import { Link } from 'react-router-dom'
import { useTitle } from '@/lib/use-title.ts'

export function NotFoundPage() {
  useTitle('Page not found')
  return (
    <div className="mx-auto max-w-[46rem] px-4 py-20 sm:px-6">
      <h1 className="text-[2rem]">Page not found</h1>
      <p className="mt-3">
        <Link to="/" className="prose-link">
          See all lessons
        </Link>
      </p>
    </div>
  )
}
